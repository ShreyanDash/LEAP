import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeftRight, Copy, Volume2, Heart } from 'lucide-react';
import { Card, CardContent } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Textarea } from '@/app/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { toast } from 'sonner';
import { translate } from '@/utils/gemini-client';

interface TranslateScreenProps {
  onXPEarned: (xp: number) => void;
}

export const TranslateScreen: React.FC<TranslateScreenProps> = ({ onXPEarned }) => {
  const [inputText, setInputText] = useState('');
  const [outputText, setOutputText] = useState('');
  const [fromLang, setFromLang] = useState('tamil');
  const [toLang, setToLang] = useState('english');
  const [isTranslating, setIsTranslating] = useState(false);

  const handleTranslate = async () => {
    if (!inputText.trim()) {
      toast.error('Please enter some text to translate');
      return;
    }

    setIsTranslating(true);

    try {
      const translatedText = await translate(inputText, fromLang, toLang);
      setOutputText(translatedText);
      toast.success('Translation complete! ✨');
      onXPEarned(10);
    } catch (error: any) {
      console.error('Translation error:', error);
      toast.error('Translation failed: ' + (error.message || 'Unknown error'));
    } finally {
      setIsTranslating(false);
    }
  };

  const handleSwapLanguages = () => {
    setFromLang(toLang);
    setToLang(fromLang);
    setInputText(outputText);
    setOutputText(inputText);
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard! 📋');
  };

  const handleSpeak = (text: string, lang: string) => {
    // 1. Map our standard app languages to speech codes
    const langCodeMap: Record<string, string> = {
      tamil: 'ta-IN',
      hindi: 'hi-IN',
      telugu: 'te-IN',
      odia: 'or-IN',
      english: 'en-US'
    };
    
    const tlMap: Record<string, string> = {
      tamil: 'ta',
      hindi: 'hi',
      telugu: 'te',
      odia: 'or',
      english: 'en'
    };

    const langCode = langCodeMap[lang] || 'en-US';
    const tlCode = tlMap[lang] || 'en';

    // 2. Odia specific Hack: Most phones/PCs do not have a built-in "offline" voice engine for Odia yet.
    // So we use an HTML5 Audio cloud-fallback trick to make it speak over the internet!
    if (lang === 'odia') {
      try {
        window.speechSynthesis.cancel(); // stop anything playing
        toast.info("Fetching Odia voice from cloud...");
        // This is a direct audio stream URL hack
        const audioUrl = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(text)}&tl=${tlCode}&client=tw-ob`;
        const audio = new Audio(audioUrl);
        audio.play().catch(e => {
          console.error(e);
          toast.error("Sorry, Odia speech is blocked by your browser's security settings right now!");
        });
        return;
      } catch (err) {
        console.error(err);
      }
    }

    // 3. Normal built-in speech engine for Tamil, Hindi, Telugu, English
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = langCode;
      utterance.rate = 0.9;
      
      utterance.onerror = () => {
         toast.error(`Your device might not have the ${lang} voice pack installed locally!`);
      };

      speechSynthesis.speak(utterance);
    } else {
      toast.error('Speech synthesis not supported on your browser');
    }
  };

  return (
    <div className="pb-20 px-4 pt-4 space-y-4">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent mb-2">
          Translation Magic ✨
        </h1>
        <p className="text-gray-600">Translate between Tamil and English</p>
      </motion.div>

      {/* Language Selector */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Card className="bg-gradient-to-r from-blue-50 to-purple-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Select value={fromLang} onValueChange={setFromLang}>
                <SelectTrigger className="flex-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="tamil">தமிழ் (Tamil)</SelectItem>
                  <SelectItem value="english">English</SelectItem>
                  <SelectItem value="hindi">हिन्दी (Hindi)</SelectItem>
                  <SelectItem value="telugu">తెలుగు (Telugu)</SelectItem>
                  <SelectItem value="odia">ଓଡ଼ିଆ (Odia)</SelectItem>
                </SelectContent>
              </Select>

              <Button
                variant="outline"
                size="icon"
                onClick={handleSwapLanguages}
                className="shrink-0 rounded-full"
              >
                <ArrowLeftRight className="w-4 h-4" />
              </Button>

              <Select value={toLang} onValueChange={setToLang}>
                <SelectTrigger className="flex-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="english">English</SelectItem>
                  <SelectItem value="tamil">தமிழ் (Tamil)</SelectItem>
                  <SelectItem value="hindi">हिन्दी (Hindi)</SelectItem>
                  <SelectItem value="telugu">తెలుగు (Telugu)</SelectItem>
                  <SelectItem value="odia">ଓଡ଼ିଆ (Odia)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Input Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <Card>
          <CardContent className="pt-6 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">Enter text</label>
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleSpeak(inputText, fromLang)}
                  disabled={!inputText}
                  className="h-8 w-8"
                >
                  <Volume2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
            <Textarea
              placeholder={`Type or paste ${fromLang === 'tamil' ? 'Tamil' : 'English'} text here...`}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="min-h-[120px] text-base resize-none"
            />
            <div className="text-xs text-gray-500 text-right">
              {inputText.length} characters
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Translate Button */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.3 }}
      >
        <Button
          onClick={handleTranslate}
          disabled={isTranslating || !inputText.trim()}
          className="w-full h-14 text-lg bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
        >
          {isTranslating ? 'Translating...' : 'Translate 🔮'}
        </Button>
      </motion.div>

      {/* Output Section */}
      {outputText && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="bg-gradient-to-br from-green-50 to-blue-50">
            <CardContent className="pt-6 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Translation</label>
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleSpeak(outputText, toLang)}
                    className="h-8 w-8"
                  >
                    <Volume2 className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleCopy(outputText)}
                    className="h-8 w-8"
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              <div className="p-4 bg-white rounded-lg min-h-[120px] text-base">
                {outputText}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Tips Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <Card className="bg-gradient-to-r from-yellow-50 to-orange-50">
          <CardContent className="pt-6">
            <div className="flex gap-3">
              <div className="text-2xl">💡</div>
              <div>
                <h3 className="font-semibold text-yellow-800 mb-1">Pro Tip!</h3>
                <p className="text-sm text-yellow-700">
                  You earn 10 XP for each translation! Keep practicing to level up faster. 🚀
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};
