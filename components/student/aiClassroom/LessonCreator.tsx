import React, { useContext, useState } from 'react';
import { LessonContext, LessonContent } from '../../../contexts/LessonContext';
import { ThemeContext } from '../../../contexts/ThemeContext';
import { MoonIcon, SunIcon } from '../../icons/Icons';
import { aiClassroomService } from '../../../services/aiClassroomService';
import EnhancedLessonConfigForm, {
  LessonConfig,
} from './EnhancedLessonConfigForm';

interface LessonCreatorProps {
  onLessonCreated: (lessonId: string) => void;
  onCancel: () => void;
  variant?: 'page' | 'embedded'; // 'page' implies full background/layout control, 'embedded' delegates to parent
}

const LessonCreator: React.FC<LessonCreatorProps> = ({
  onLessonCreated,
  onCancel,
  variant = 'page',
}) => {
  const { createLesson } = useContext(LessonContext) || {};
  const { theme, toggleTheme } = useContext(ThemeContext);
  const [step, setStep] = useState<'form' | 'generating'>('form');
  const [isLoading, setIsLoading] = useState(false);
  const [currentConfig, setCurrentConfig] = useState<LessonConfig | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleGenerateLesson = async (config: LessonConfig) => {
    setCurrentConfig(config);
    setStep('generating');
    setIsLoading(true);

    try {
      const generatedContent =
        await aiClassroomService.generateLessonContent(
          config.subject || 'General',
          config.gradeLevel,
          config.topic,
          config.duration,
          config.objectives.filter((obj) => obj.trim()),
          config.stream,
          config.chapter,
          config.useEthiopianCurriculum,
          config.region
        );

      const lessonId = await createLesson?.({
        ...generatedContent,
        subject: config.subject || 'General',
        gradeLevel: config.gradeLevel,
        duration: config.duration,
        title: config.topic,
        localContext: {
          chapter: config.chapter,
          region: config.region,
          stream: config.stream
        },
      });

      // RAG feedback is now handled permanently in the Classroom UI
      if (generatedContent.rag_status === 'fallback' && config.useEthiopianCurriculum) {
        console.warn("RAG fallback triggered (using general knowledge)");
        // Update user-facing status (optional: can be part of final message)
        // Ideally, we'd pass this warning to the parent or show a toast if possible.
        // For now, let's append it to the success callback context if we could, 
        // but onLessonCreated expects strict lessonId.
        // We'll settle for logging and potentially showing an ephemeral message if user stays on page (which they won't).

        // BETTER: Alert the user *before* redirecting? No, that's disruptive. 
        // Maybe we can update the status message briefly before success?
        setStatusMessage("Note: Curriculum content not available for this chapter. Lesson generated using general knowledge.");
        // Short delay to let user read?
        await new Promise(resolve => setTimeout(resolve, 2000));
      }

      if (lessonId) {
        onLessonCreated(lessonId);
      }
    } catch (error) {
      console.error('Failed to create lesson:', error);
      alert('Failed to create lesson. Please try again.');
      setStep('form');
    } finally {
      setIsLoading(false);
    }
  };

  if (step === 'generating' && isLoading) {
    return (
      <div className={`flex flex-col items-center justify-center ${variant === 'page' ? 'min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-slate-900 dark:to-slate-800' : 'h-full py-12'}`}>
        <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md p-6 rounded-2xl shadow-xl flex flex-col items-center max-w-md mx-auto text-center border border-white/20">
          <div className="w-12 h-12 border-4 border-dashed rounded-full animate-spin border-indigo-600 dark:border-indigo-400 mb-4"></div>
          <h3 className="mt-4 text-xl font-bold text-gray-900 dark:text-white">
            Crafting Your Lesson
          </h3>
          <p className="mt-2 text-gray-600 dark:text-gray-300">
            {statusMessage ? (
              <span className="text-amber-600 dark:text-amber-400 font-medium animate-pulse">
                {statusMessage}
              </span>
            ) : (
              <>
                Our AI is analyzing {currentConfig?.useEthiopianCurriculum ? 'Ethiopian curriculum standards' : 'global educational standards'} to build a personalized plan for <strong>{currentConfig?.topic}</strong>.
              </>
            )}
          </p>
          <div className="mt-4 flex gap-2">
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '0s' }}></span>
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '0.2s' }}></span>
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '0.4s' }}></span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={variant === 'page' ? "min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-slate-900 dark:to-slate-800 p-6" : "w-full"}>
      <div className={variant === 'page' ? "max-w-4xl mx-auto" : ""}>
        <EnhancedLessonConfigForm
          onConfigChange={setCurrentConfig}
          onGenerateLesson={handleGenerateLesson}
          isLoading={isLoading}
          onBack={onCancel}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      </div>
    </div>
  );
};

export default LessonCreator;
