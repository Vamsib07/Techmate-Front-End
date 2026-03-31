import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Play, Video, Monitor } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function VideoDemo() {
  const [isPlaying, setIsPlaying] = useState(false);

  return (
    <section className="py-20 bg-white">
      <div className="container mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            See TechBuddy in Action
          </h2>
          <p className="text-xl text-gray-600">
            Watch how a typical session works from start to finish
          </p>
        </motion.div>

        <div className="max-w-5xl mx-auto">
          {/* Video Player Mockup */}
          <div className="relative rounded-2xl overflow-hidden shadow-2xl bg-gray-900 aspect-video">
            {!isPlaying ? (
              <div className="absolute inset-0 bg-gradient-to-br from-blue-600/90 to-emerald-500/90 flex items-center justify-center">
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setIsPlaying(true)}
                  className="w-24 h-24 bg-white rounded-full flex items-center justify-center shadow-2xl"
                >
                  <Play className="w-10 h-10 text-blue-600 ml-2" fill="currentColor" />
                </motion.button>
                <div className="absolute bottom-8 left-8 text-white">
                  <h3 className="text-2xl font-bold mb-2">Watch Demo: iPhone WiFi Setup</h3>
                  <p className="text-blue-100">See how Sarah helped John connect his iPhone • 3:45</p>
                </div>
              </div>
            ) : (
              <div className="absolute inset-0 bg-gray-800 flex items-center justify-center">
                <div className="text-center text-white">
                  <Monitor className="w-16 h-16 mx-auto mb-4 animate-pulse" />
                  <p className="text-lg">Video demo would play here</p>
                  <p className="text-sm text-gray-400 mt-2">In production, embed a real video walkthrough</p>
                  <Button
                    onClick={() => setIsPlaying(false)}
                    variant="outline"
                    className="mt-4 bg-white/10 border-white/20 text-white hover:bg-white/20"
                  >
                    Reset Preview
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}