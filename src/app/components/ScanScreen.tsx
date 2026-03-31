import React, { useState, useRef } from 'react';
import { motion } from 'motion/react';
import { Camera, Upload, Image as ImageIcon, Loader2, Copy } from 'lucide-react';
import { Card, CardContent } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { toast } from 'sonner';
import { createWorker } from 'tesseract.js';
import { translate } from '@/utils/gemini-client';

interface ScanScreenProps {
  onXPEarned: (xp: number) => void;
}

export const ScanScreen: React.FC<ScanScreenProps> = ({ onXPEarned }) => {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [extractedText, setExtractedText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [targetLang, setTargetLang] = useState('tamil');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleImageSelect = async (file: File) => {
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      const imageUrl = e.target?.result as string;
      setSelectedImage(imageUrl);
      await processImage(imageUrl);
    };
    reader.readAsDataURL(file);
  };

  const processImage = async (imageUrl: string) => {
    setIsProcessing(true);
    setProgress(0);
    setExtractedText('');
    setTranslatedText('');

    try {
      // OCR with Tesseract.js
      setProgress(10);
      toast.info('Analyzing image... 🔍');

      const worker = await createWorker('eng', 1, {
        logger: (m) => {
          if (m.status === 'recognizing text') {
            setProgress(10 + m.progress * 60);
          }
        },
      });

      const { data: { text } } = await worker.recognize(imageUrl);
      await worker.terminate();

      if (!text.trim()) {
        toast.error('No text found in image');
        setIsProcessing(false);
        return;
      }

      setExtractedText(text);
      setProgress(80);
      toast.success('Text extracted! 📝');

      // Translate extracted text
      const translatedResult = await translate(text, 'english', targetLang);

      setTranslatedText(translatedResult);
      setProgress(100);
      toast.success('Translation complete! ✨');

      onXPEarned(30);

    } catch (error) {
      console.error('OCR error:', error);
      toast.error('Failed to process image');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard! 📋');
  };

  return (
    <div className="pb-20 px-4 pt-4 space-y-4">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-green-600 bg-clip-text text-transparent mb-2">
          Image Scanner 📸
        </h1>
        <p className="text-gray-600">Extract and translate text from images</p>
      </motion.div>

      {/* Language Selector */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.05 }}
      >
        <Card className="bg-gradient-to-r from-blue-50 to-green-50">
          <CardContent className="pt-4 pb-4">
            <label className="text-xs font-medium text-gray-500 mb-1 block">Translate to:</label>
            <Select value={targetLang} onValueChange={setTargetLang}>
              <SelectTrigger>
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
          </CardContent>
        </Card>
      </motion.div>

      {/* Upload Options */}
      {!selectedImage && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="space-y-3"
        >
          <Card 
            className="bg-gradient-to-br from-blue-500 to-purple-500 text-white cursor-pointer hover:shadow-lg transition-shadow"
            onClick={() => cameraInputRef.current?.click()}
          >
            <CardContent className="pt-6 pb-6">
              <div className="flex flex-col items-center text-center gap-3">
                <Camera className="w-12 h-12" />
                <div>
                  <h3 className="font-semibold text-lg">Take Photo</h3>
                  <p className="text-sm text-white/80">Use your camera</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card 
            className="bg-gradient-to-br from-green-500 to-teal-500 text-white cursor-pointer hover:shadow-lg transition-shadow"
            onClick={() => fileInputRef.current?.click()}
          >
            <CardContent className="pt-6 pb-6">
              <div className="flex flex-col items-center text-center gap-3">
                <Upload className="w-12 h-12" />
                <div>
                  <h3 className="font-semibold text-lg">Upload Image</h3>
                  <p className="text-sm text-white/80">Choose from gallery</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => e.target.files?.[0] && handleImageSelect(e.target.files[0])}
            className="hidden"
          />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => e.target.files?.[0] && handleImageSelect(e.target.files[0])}
            className="hidden"
          />
        </motion.div>
      )}

      {/* Selected Image */}
      {selectedImage && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
        >
          <Card>
            <CardContent className="pt-6">
              <div className="relative">
                <img
                  src={selectedImage}
                  alt="Selected"
                  className="w-full rounded-lg max-h-64 object-contain bg-gray-50"
                />
                {isProcessing && (
                  <div className="absolute inset-0 bg-black/50 rounded-lg flex items-center justify-center">
                    <div className="text-white text-center">
                      <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" />
                      <p className="text-sm">Processing... {Math.round(progress)}%</p>
                    </div>
                  </div>
                )}
              </div>
              {!isProcessing && (
                <Button
                  onClick={() => {
                    setSelectedImage(null);
                    setExtractedText('');
                    setTranslatedText('');
                  }}
                  variant="outline"
                  className="w-full mt-4"
                >
                  Choose Different Image
                </Button>
              )}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Extracted Text */}
      {extractedText && !isProcessing && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="bg-gradient-to-br from-blue-50 to-indigo-50">
            <CardContent className="pt-6 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium flex items-center gap-2">
                  <ImageIcon className="w-4 h-4" />
                  Extracted Text (English)
                </label>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleCopy(extractedText)}
                  className="h-8 w-8"
                >
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
              <div className="p-4 bg-white rounded-lg">
                <p className="text-sm whitespace-pre-wrap">{extractedText}</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Translated Text */}
      {translatedText && !isProcessing && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card className="bg-gradient-to-br from-green-50 to-emerald-50">
            <CardContent className="pt-6 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Translated Text</label>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleCopy(translatedText)}
                  className="h-8 w-8"
                >
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
              <div className="p-4 bg-white rounded-lg">
                <p className="text-sm whitespace-pre-wrap">{translatedText}</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Tips */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <Card className="bg-gradient-to-r from-purple-50 to-pink-50">
          <CardContent className="pt-6">
            <div className="flex gap-3">
              <div className="text-2xl">💡</div>
              <div>
                <h3 className="font-semibold text-purple-800 mb-1">Scanning Tips</h3>
                <ul className="text-sm text-purple-700 space-y-1">
                  <li>• Use clear, well-lit images</li>
                  <li>• Make sure text is readable</li>
                  <li>• Earn 30 XP for each scan! 🎉</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};
