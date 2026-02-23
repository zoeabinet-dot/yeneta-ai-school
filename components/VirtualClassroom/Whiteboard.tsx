import React, { useState, useEffect } from 'react';
import { LessonStep, LessonStepType, QuizOption } from '../../types';
import { generateImage } from '../../services/geminiService';
import { Loader2, Lightbulb, CheckCircle, XCircle, FileQuestion, Activity, BrainCircuit, Settings } from 'lucide-react';
import { useImageGeneration } from '../../contexts/ImageGenerationContext';
import { ImageGenerationMode } from '../../types';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css'; // Ensure Katex CSS is available if possible, or assume it is loaded globally

interface WhiteboardProps {
  step: LessonStep;
  onQuizAnswer: (isCorrect: boolean) => void;
  isAdapting: boolean;
  ragStatus?: string;
}

const stepIcons: { [key in LessonStepType]: React.ReactElement } = {
  [LessonStepType.LECTURE]: <Lightbulb className="h-6 w-6 text-blue-500" />,
  [LessonStepType.IMAGE]: <FileQuestion className="h-6 w-6 text-green-500" />,
  [LessonStepType.QUIZ]: <FileQuestion className="h-6 w-6 text-purple-500" />,
  [LessonStepType.ACTIVITY]: <Activity className="h-6 w-6 text-orange-500" />,
};

const Whiteboard: React.FC<WhiteboardProps> = ({ step, onQuizAnswer, isAdapting, ragStatus }) => {
  const { mode: imageGenerationMode } = useImageGeneration();
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedOption, setSelectedOption] = useState<QuizOption | null>(null);
  const [answered, setAnswered] = useState(false);

  useEffect(() => {
    if (step.type === LessonStepType.IMAGE) {
      const fetchImage = async () => {
        setIsLoading(true);
        setError(null);
        setImageUrl(null);
        try {
          const url = await generateImage(step.content, imageGenerationMode);
          setImageUrl(url);
        } catch (err: any) {
          setError(err.message || 'Failed to load image.');
        } finally {
          setIsLoading(false);
        }
      };
      fetchImage();
    }
    setAnswered(false);
    setSelectedOption(null);
  }, [step]);

  const handleOptionClick = (option: QuizOption) => {
    if (answered) return;
    setSelectedOption(option);
    setAnswered(true);
    onQuizAnswer(option.isCorrect);
  };

  const getOptionClasses = (option: QuizOption) => {
    if (!answered) {
      return "border-gray-300 dark:border-gray-600 hover:border-indigo-500 dark:hover:border-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/50";
    }
    if (option.isCorrect) {
      return "border-green-500 bg-green-100 dark:bg-green-900/50 text-green-800 dark:text-green-300";
    }
    if (option === selectedOption && !option.isCorrect) {
      return "border-red-500 bg-red-100 dark:bg-red-900/50 text-red-800 dark:text-red-300";
    }
    return "border-gray-300 dark:border-gray-700 opacity-60";
  };

  const renderContent = () => {
    switch (step.type) {
      case LessonStepType.IMAGE:
        return (
          <div className="flex flex-col items-center justify-center">
            {isLoading && <Loader2 className="h-12 w-12 animate-spin text-indigo-600" />}
            {error && <p className="text-red-500">{error}</p>}
            {imageUrl && <img src={imageUrl} alt={step.content} className="rounded-lg object-contain max-h-full w-full" />}
            <p className="text-center text-gray-500 dark:text-gray-400 mt-2 text-sm italic">{step.content}</p>
          </div>
        );
      case LessonStepType.QUIZ:
        return (
          <div>
            <p className="text-lg font-semibold mb-4">{step.content}</p>
            <div className="space-y-3">
              {step.quizOptions?.map((option, index) => (
                <button
                  key={index}
                  onClick={() => handleOptionClick(option)}
                  disabled={answered}
                  className={`w-full text-left p-4 border rounded-lg transition-all flex items-center justify-between ${getOptionClasses(option)}`}
                >
                  <span>{option.option}</span>
                  {answered && option.isCorrect && <CheckCircle className="h-5 w-5 text-green-600" />}
                  {answered && selectedOption === option && !option.isCorrect && <XCircle className="h-5 w-5 text-red-600" />}
                </button>
              ))}
            </div>
            {answered && (
              <div className={`mt-4 text-center font-bold ${selectedOption?.isCorrect ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                {selectedOption?.isCorrect ? "Correct! Well done!" : "Not quite, the correct answer is marked in green."}
              </div>
            )}
          </div>
        );
      case LessonStepType.LECTURE:
      case LessonStepType.ACTIVITY:
      default:
        // Use ReactMarkdown for rich text rendering
        return (
          <div className="prose dark:prose-invert max-w-none text-gray-800 dark:text-gray-200">
            <ReactMarkdown
              remarkPlugins={[remarkMath]}
              rehypePlugins={[rehypeKatex]}
              components={{
                h1: ({ node, ...props }) => <h1 className="text-3xl font-bold mt-6 mb-4 text-indigo-700 dark:text-indigo-400" {...props} />,
                h2: ({ node, ...props }) => <h2 className="text-2xl font-semibold mt-5 mb-3 text-gray-800 dark:text-gray-100 border-b pb-1 border-gray-200 dark:border-gray-700" {...props} />,
                h3: ({ node, ...props }) => <h3 className="text-xl font-medium mt-4 mb-2 text-indigo-600 dark:text-indigo-300" {...props} />,
                p: ({ node, ...props }) => <p className="mb-4 leading-relaxed" {...props} />,
                ul: ({ node, ...props }) => <ul className="list-disc pl-6 mb-4 space-y-1" {...props} />,
                ol: ({ node, ...props }) => <ol className="list-decimal pl-6 mb-4 space-y-1" {...props} />,
                li: ({ node, ...props }) => <li className="mb-1" {...props} />,
                blockquote: ({ node, ...props }) => <blockquote className="border-l-4 border-indigo-500 pl-4 italic my-4 bg-gray-50 dark:bg-gray-800/50 py-2 pr-2 rounded-r" {...props} />,
                code: ({ node, inline, className, children, ...props }: any) => {
                  const match = /language-(\w+)/.exec(className || '');
                  return !inline && match ? (
                    <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto my-4 text-sm">
                      <code className={className} {...props}>{children}</code>
                    </pre>
                  ) : (
                    <code className="bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded text-sm font-mono text-pink-600 dark:text-pink-400" {...props}>{children}</code>
                  )
                },
                table: ({ node, ...props }) => <div className="overflow-x-auto my-4"><table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 border border-gray-200 dark:border-gray-700 rounded-lg" {...props} /></div>,
                thead: ({ node, ...props }) => <thead className="bg-gray-50 dark:bg-gray-800" {...props} />,
                tbody: ({ node, ...props }) => <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700" {...props} />,
                tr: ({ node, ...props }) => <tr className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors" {...props} />,
                th: ({ node, ...props }) => <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider" {...props} />,
                td: ({ node, ...props }) => <td className="px-6 py-4 whitespace-normal text-sm text-gray-500 dark:text-gray-400" {...props} />,
              }}
            >
              {step.content}
            </ReactMarkdown>
          </div>
        );
    }
  };

  const getModeDisplayName = (mode: ImageGenerationMode) => {
    switch (mode) {
      case ImageGenerationMode.GOOGLE_AI_BILLING:
        return "Google AI";
      case ImageGenerationMode.TEXT_ONLY:
        return "Text Only";
      case ImageGenerationMode.ALTERNATIVE_APIS:
        return "Free APIs";
      default:
        return mode;
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-6 h-[524px] relative flex flex-col">
      <div className="flex-shrink-0 flex items-center justify-between mb-4 pb-4 border-b dark:border-gray-700">
        <div className="flex items-center space-x-3">
          {stepIcons[step.type]}
          <h3 className="text-2xl font-bold text-gray-800 dark:text-gray-100">{step.title}</h3>
          <span className="text-sm font-medium text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded-full">{step.duration} min</span>

          {/* RAG Status Indicator */}
          {ragStatus && (
            <span className={`text-xs font-semibold px-2 py-1 rounded-md border ${ragStatus === 'success'
              ? 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800'
              : ragStatus === 'fallback'
                ? 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800'
                : 'bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700'
              }`}>
              {ragStatus === 'success' ? 'Using Curriculum' : ragStatus === 'fallback' ? 'Using AI Knowledge' : 'AI Generated'}
            </span>
          )}
          <div className="flex items-center space-x-2 text-xs text-gray-500 dark:text-gray-400">
            <Settings className="h-3 w-3" />
            <span>{getModeDisplayName(imageGenerationMode)}</span>
          </div>
        </div>
      </div>
      <div className={`flex-grow overflow-y-auto pr-2 -mr-4 ${isAdapting ? 'opacity-20 blur-sm transition-all' : ''}`}>
        {renderContent()}
      </div>
      {isAdapting && (
        <div className="absolute inset-0 bg-white/80 dark:bg-gray-800/80 flex flex-col items-center justify-center space-y-4 rounded-xl">
          <BrainCircuit className="h-16 w-16 text-indigo-500 animate-pulse" />
          <p className="text-lg font-semibold text-gray-700 dark:text-gray-300">Rethinking the approach...</p>
          <p className="text-sm text-gray-500 dark:text-gray-400">The AI Teacher is preparing a new explanation!</p>
        </div>
      )}
    </div>
  );
};

export default Whiteboard;