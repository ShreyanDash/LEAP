import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { createClient } from "npm:@supabase/supabase-js";
import * as kv from "./kv_store.tsx";

const app = new Hono();

// Create Supabase client
const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Health check endpoint
app.get("/make-server-99aad529/health", (c) => {
  return c.json({ status: "ok" });
});

// ============= AUTH ROUTES =============

// Sign up with email and password
app.post("/make-server-99aad529/signup", async (c) => {
  try {
    const { email, password, name, ageGroup } = await c.req.json();
    
    if (!email || !password || !name) {
      return c.json({ error: "Email, password, and name are required" }, 400);
    }

    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name },
      // Automatically confirm the user's email since an email server hasn't been configured.
      email_confirm: true
    });

    if (authError) {
      console.error('Signup error:', authError);
      return c.json({ error: `Signup error: ${authError.message}` }, 400);
    }

    // Create user profile
    const userId = authData.user.id;
    const userProfile = {
      userId,
      name,
      email,
      ageGroup: ageGroup || 'teen',
      xp: 0,
      level: 1,
      streak: 0,
      lastActive: new Date().toISOString(),
      badges: [],
      createdAt: new Date().toISOString()
    };

    await kv.set(`user:${userId}`, userProfile);

    return c.json({ 
      success: true, 
      user: authData.user,
      profile: userProfile 
    });
  } catch (error) {
    console.error('Signup error:', error);
    return c.json({ error: `Signup failed: ${error}` }, 500);
  }
});

// Get user profile
app.get("/make-server-99aad529/profile", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Unauthorized: No token provided' }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (error || !user) {
      return c.json({ error: 'Unauthorized: Invalid token' }, 401);
    }

    const profile = await kv.get(`user:${user.id}`);
    
    if (!profile) {
      return c.json({ error: 'Profile not found' }, 404);
    }

    return c.json({ profile });
  } catch (error) {
    console.error('Get profile error:', error);
    return c.json({ error: `Failed to get profile: ${error}` }, 500);
  }
});

// Update user profile
app.put("/make-server-99aad529/profile", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Unauthorized: No token provided' }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (error || !user) {
      return c.json({ error: 'Unauthorized: Invalid token' }, 401);
    }

    const updates = await c.req.json();
    const currentProfile = await kv.get(`user:${user.id}`);
    
    if (!currentProfile) {
      return c.json({ error: 'Profile not found' }, 404);
    }

    const updatedProfile = { ...currentProfile, ...updates };
    await kv.set(`user:${user.id}`, updatedProfile);

    return c.json({ success: true, profile: updatedProfile });
  } catch (error) {
    console.error('Update profile error:', error);
    return c.json({ error: `Failed to update profile: ${error}` }, 500);
  }
});

// ============= GAMIFICATION ROUTES =============

// Add XP and check for level up
app.post("/make-server-99aad529/add-xp", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { xp, activity } = await c.req.json();
    const profile = await kv.get(`user:${user.id}`);
    
    if (!profile) {
      return c.json({ error: 'Profile not found' }, 404);
    }

    const newXP = (profile.xp || 0) + xp;
    const newLevel = Math.floor(newXP / 100) + 1;
    const leveledUp = newLevel > (profile.level || 1);

    profile.xp = newXP;
    profile.level = newLevel;
    profile.lastActive = new Date().toISOString();

    await kv.set(`user:${user.id}`, profile);

    // Log activity
    const activityLog = {
      userId: user.id,
      activity,
      xp,
      timestamp: new Date().toISOString()
    };
    await kv.set(`activity:${user.id}:${Date.now()}`, activityLog);

    return c.json({ 
      success: true, 
      xp: newXP, 
      level: newLevel, 
      leveledUp 
    });
  } catch (error) {
    console.error('Add XP error:', error);
    return c.json({ error: `Failed to add XP: ${error}` }, 500);
  }
});

// Update streak
app.post("/make-server-99aad529/update-streak", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const profile = await kv.get(`user:${user.id}`);
    if (!profile) {
      return c.json({ error: 'Profile not found' }, 404);
    }

    const lastActive = new Date(profile.lastActive);
    const now = new Date();
    const daysDiff = Math.floor((now.getTime() - lastActive.getTime()) / (1000 * 60 * 60 * 24));

    if (daysDiff === 0) {
      // Same day, no change
      return c.json({ streak: profile.streak || 0 });
    } else if (daysDiff === 1) {
      // Next day, increment streak
      profile.streak = (profile.streak || 0) + 1;
    } else {
      // Streak broken
      profile.streak = 1;
    }

    profile.lastActive = now.toISOString();
    await kv.set(`user:${user.id}`, profile);

    return c.json({ streak: profile.streak });
  } catch (error) {
    console.error('Update streak error:', error);
    return c.json({ error: `Failed to update streak: ${error}` }, 500);
  }
});

// Award badge
app.post("/make-server-99aad529/award-badge", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { badgeId, badgeName, badgeDescription } = await c.req.json();
    const profile = await kv.get(`user:${user.id}`);
    
    if (!profile) {
      return c.json({ error: 'Profile not found' }, 404);
    }

    profile.badges = profile.badges || [];
    
    // Check if badge already exists
    if (!profile.badges.find((b: any) => b.id === badgeId)) {
      profile.badges.push({
        id: badgeId,
        name: badgeName,
        description: badgeDescription,
        earnedAt: new Date().toISOString()
      });
      await kv.set(`user:${user.id}`, profile);
      return c.json({ success: true, newBadge: true, badges: profile.badges });
    }

    return c.json({ success: true, newBadge: false, badges: profile.badges });
  } catch (error) {
    console.error('Award badge error:', error);
    return c.json({ error: `Failed to award badge: ${error}` }, 500);
  }
});

// ============= TRANSLATION ROUTES =============

// Translate text (Tamil <-> English)
app.post("/make-server-99aad529/translate", async (c) => {
  try {
    const { text, from, to } = await c.req.json();
    
    // In a real app, this would call Google Translate API or similar
    // For now, we'll return a mock translation
    const translation = `[Translated from ${from} to ${to}]: ${text}`;
    
    return c.json({ 
      success: true, 
      originalText: text,
      translatedText: translation,
      from,
      to
    });
  } catch (error) {
    console.error('Translation error:', error);
    return c.json({ error: `Translation failed: ${error}` }, 500);
  }
});

// ============= BOOK LIBRARY ROUTES =============

// Get all books
app.get("/make-server-99aad529/books", async (c) => {
  try {
    const books = await kv.getByPrefix('book:');
    return c.json({ books });
  } catch (error) {
    console.error('Get books error:', error);
    return c.json({ error: `Failed to get books: ${error}` }, 500);
  }
});

// Get book by ID
app.get("/make-server-99aad529/books/:id", async (c) => {
  try {
    const bookId = c.req.param('id');
    const book = await kv.get(`book:${bookId}`);
    
    if (!book) {
      return c.json({ error: 'Book not found' }, 404);
    }

    return c.json({ book });
  } catch (error) {
    console.error('Get book error:', error);
    return c.json({ error: `Failed to get book: ${error}` }, 500);
  }
});

// Save reading progress
app.post("/make-server-99aad529/reading-progress", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { bookId, progress, completed } = await c.req.json();
    
    const progressData = {
      userId: user.id,
      bookId,
      progress,
      completed,
      lastRead: new Date().toISOString()
    };

    await kv.set(`progress:${user.id}:${bookId}`, progressData);

    return c.json({ success: true, progress: progressData });
  } catch (error) {
    console.error('Save progress error:', error);
    return c.json({ error: `Failed to save progress: ${error}` }, 500);
  }
});

// Get user's reading progress
app.get("/make-server-99aad529/my-progress", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const progressList = await kv.getByPrefix(`progress:${user.id}:`);
    return c.json({ progress: progressList });
  } catch (error) {
    console.error('Get progress error:', error);
    return c.json({ error: `Failed to get progress: ${error}` }, 500);
  }
});

// ============= CHAT/MESSAGING ROUTES =============

// Send message
app.post("/make-server-99aad529/messages/send", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { recipientId, message, autoTranslate } = await c.req.json();
    
    const messageData = {
      id: `msg:${Date.now()}:${Math.random()}`,
      senderId: user.id,
      recipientId,
      message,
      autoTranslate,
      timestamp: new Date().toISOString(),
      read: false
    };

    // Store message in both users' message lists
    await kv.set(`message:${user.id}:${recipientId}:${Date.now()}`, messageData);
    await kv.set(`message:${recipientId}:${user.id}:${Date.now()}`, messageData);

    return c.json({ success: true, message: messageData });
  } catch (error) {
    console.error('Send message error:', error);
    return c.json({ error: `Failed to send message: ${error}` }, 500);
  }
});

// Get messages between two users
app.get("/make-server-99aad529/messages/:otherUserId", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const otherUserId = c.req.param('otherUserId');
    const messages = await kv.getByPrefix(`message:${user.id}:${otherUserId}:`);

    return c.json({ messages });
  } catch (error) {
    console.error('Get messages error:', error);
    return c.json({ error: `Failed to get messages: ${error}` }, 500);
  }
});

// Get all conversations
app.get("/make-server-99aad529/conversations", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const allMessages = await kv.getByPrefix(`message:${user.id}:`);
    
    // Group by conversation partner
    const conversations = new Map();
    allMessages.forEach((msg: any) => {
      const partnerId = msg.senderId === user.id ? msg.recipientId : msg.senderId;
      if (!conversations.has(partnerId) || 
          new Date(msg.timestamp) > new Date(conversations.get(partnerId).timestamp)) {
        conversations.set(partnerId, msg);
      }
    });

    return c.json({ conversations: Array.from(conversations.values()) });
  } catch (error) {
    console.error('Get conversations error:', error);
    return c.json({ error: `Failed to get conversations: ${error}` }, 500);
  }
});

// ============= AI CHATBOT ROUTES =============

// Chat with AI
app.post("/make-server-99aad529/ai-chat", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { message } = await c.req.json();
    
    // In a real app, this would call an AI API (OpenAI, etc.)
    // For now, return a friendly mock response
    let response = '';
    
    if (message.toLowerCase().includes('translate')) {
      response = "I'd be happy to help you translate! 🌟 Just tell me the word or sentence you want to translate, and I'll help you learn both Tamil and English! ✨";
    } else if (message.toLowerCase().includes('book')) {
      response = "Great choice! 📚 Reading is amazing for learning! I recommend starting with stories that match your interests. What kind of books do you like - adventure, fantasy, or real-life stories? 🎯";
    } else if (message.toLowerCase().includes('hello') || message.toLowerCase().includes('hi')) {
      response = "Hello! 👋 I'm so excited to help you on your language learning journey! How can I assist you today? 😊";
    } else {
      response = "That's interesting! 🤔 I'm here to help you with translations, book recommendations, and learning tips. What would you like to explore today? 🌈";
    }

    const chatMessage = {
      id: `chat:${Date.now()}`,
      userId: user.id,
      userMessage: message,
      aiResponse: response,
      timestamp: new Date().toISOString()
    };

    await kv.set(`chat:${user.id}:${Date.now()}`, chatMessage);

    return c.json({ success: true, response, chatMessage });
  } catch (error) {
    console.error('AI chat error:', error);
    return c.json({ error: `AI chat failed: ${error}` }, 500);
  }
});

// Get AI chat history
app.get("/make-server-99aad529/ai-chat-history", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const chatHistory = await kv.getByPrefix(`chat:${user.id}:`);
    return c.json({ chatHistory });
  } catch (error) {
    console.error('Get chat history error:', error);
    return c.json({ error: `Failed to get chat history: ${error}` }, 500);
  }
});

// ============= INITIALIZE SAMPLE DATA =============

// Initialize sample books (called once on startup)
app.post("/make-server-99aad529/init-books", async (c) => {
  try {
    const sampleBooks = [
      {
        id: 'book1',
        title: 'The Little Star',
        titleTamil: 'சிறிய நட்சத்திரம்',
        author: 'Priya Kumar',
        language: 'English',
        ageGroup: 'kids',
        genre: 'Fantasy',
        difficulty: 'easy',
        description: 'A magical story about a little star who wants to shine brighter.',
        coverImage: 'https://images.unsplash.com/photo-1512820790803-83ca734da794'
      },
      {
        id: 'book2',
        title: 'Tamil Tales',
        titleTamil: 'தமிழ் கதைகள்',
        author: 'Ravi Shankar',
        language: 'Tamil',
        ageGroup: 'teen',
        genre: 'Culture',
        difficulty: 'medium',
        description: 'Traditional Tamil stories with beautiful illustrations.',
        coverImage: 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e'
      },
      {
        id: 'book3',
        title: 'Adventure Island',
        titleTamil: 'சாகச தீவு',
        author: 'Meena Kandasamy',
        language: 'English',
        ageGroup: 'teen',
        genre: 'Adventure',
        difficulty: 'medium',
        description: 'An exciting adventure on a mysterious island.',
        coverImage: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6'
      },
      {
        id: 'book4',
        title: 'Learning Tamil',
        titleTamil: 'தமிழ் கற்றல்',
        author: 'Dr. Anand',
        language: 'Tamil',
        ageGroup: 'young-adult',
        genre: 'Educational',
        difficulty: 'hard',
        description: 'Complete guide to mastering Tamil language.',
        coverImage: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f'
      },
      {
        id: 'book5',
        title: 'Space Explorers',
        titleTamil: 'விண்வெளி ஆராய்ச்சியாளர்கள்',
        author: 'Karthik Raj',
        language: 'English',
        ageGroup: 'young-adult',
        genre: 'Science Fiction',
        difficulty: 'hard',
        description: 'Journey through the cosmos with young space explorers.',
        coverImage: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa'
      }
    ];

    for (const book of sampleBooks) {
      await kv.set(`book:${book.id}`, book);
    }

    return c.json({ success: true, message: 'Sample books initialized' });
  } catch (error) {
    console.error('Init books error:', error);
    return c.json({ error: `Failed to initialize books: ${error}` }, 500);
  }
});

Deno.serve(app.fetch);
