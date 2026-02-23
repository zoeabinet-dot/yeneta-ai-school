import React, { useEffect, useState } from 'react';
import { useCurriculum } from '../../../hooks/useCurriculum';
import { apiService } from '../../../services/apiService';
import { CheckCircleIcon, SparklesIcon, BookOpenIcon, ChevronDownIcon, ChevronUpIcon, XCircleIcon } from '../../icons/Icons';

interface EnhancedLessonConfigFormProps {
  onConfigChange: (config: LessonConfig) => void;
  onGenerateLesson: (config: LessonConfig) => Promise<void>;
  isLoading?: boolean;
  onBack?: () => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
}

export interface LessonConfig {
  useEthiopianCurriculum: boolean;
  region?: string;
  gradeLevel: string;
  stream: string;
  subject: string;
  chapter: string;
  topic: string;
  duration: number;
  objectives: string[];
}

const ToggleSwitch: React.FC<{
  isEnabled: boolean;
  onToggle: () => void;
  label: string;
}> = ({ isEnabled, onToggle, label }) => (
  <div className="flex items-center gap-4 cursor-pointer" onClick={onToggle}>
    <div
      className={`relative inline-flex items-center h-7 rounded-full w-12 transition-colors duration-300 focus:outline-none ${isEnabled ? 'bg-gradient-to-r from-indigo-500 to-violet-600' : 'bg-gray-300 dark:bg-gray-600'
        }`}
    >
      <span
        className={`${isEnabled ? 'translate-x-6' : 'translate-x-1'
          } inline-block w-5 h-5 transform bg-white rounded-full shadow-md transition-transform duration-300`}
      />
    </div>
    <span className="text-sm font-semibold text-gray-700 dark:text-gray-200 select-none">
      {label}
    </span>
  </div>
);

const EnhancedLessonConfigForm: React.FC<EnhancedLessonConfigFormProps> = ({
  onConfigChange,
  onGenerateLesson,
  isLoading = false,
  onBack,
  theme,
  onToggleTheme,
}) => {
  const { regions, gradeLevels, streams, subjects: allSubjects, getSubjectsFor } = useCurriculum();
  const [config, setConfig] = useState<LessonConfig>({
    useEthiopianCurriculum: false,
    region: '',
    gradeLevel: '',
    stream: '',
    subject: '',
    chapter: '',
    topic: '',
    duration: 45,
    objectives: [''],
  });

  const [availableSubjects, setAvailableSubjects] = useState<string[]>([]);
  const [streamRequired, setStreamRequired] = useState(false);
  const [isSubjectsLoading, setIsSubjectsLoading] = useState(false);

  // Chapter Extraction State
  const [isExtractingChapters, setIsExtractingChapters] = useState(false);
  const [extractionError, setExtractionError] = useState<string | null>(null);
  const [extractedChapters, setExtractedChapters] = useState<{ number: string | number; title: string; label?: string }[]>([]);
  const [showExtractedContent, setShowExtractedContent] = useState(false);

  useEffect(() => {
    const loadSubjects = async () => {
      // If Curriculum Toggle is OFF, show ALL global subjects
      if (!config.useEthiopianCurriculum) {
        setAvailableSubjects(allSubjects.map(s => s.name));
        return;
      }

      if (!config.gradeLevel) {
        setAvailableSubjects([]);
        setStreamRequired(false);
        return;
      }

      // Determine if stream is required based on grade name
      const selectedGrade = gradeLevels.find(g => g.id.toString() === config.gradeLevel || g.name === config.gradeLevel);
      const gradeName = selectedGrade ? selectedGrade.name : config.gradeLevel;

      const isStreamNeeded = gradeName === 'Grade 11' || gradeName === 'Grade 12';
      setStreamRequired(isStreamNeeded);

      if (isStreamNeeded && !config.stream) {
        setAvailableSubjects([]);
        return;
      }

      setIsSubjectsLoading(true);
      try {
        let regionParam = config.region || undefined;
        let gradeParam = config.gradeLevel;
        let streamParam = config.stream || undefined;

        // If using RAG (Ethiopian Curriculum), pass Names. Using standard, pass IDs.
        if (config.useEthiopianCurriculum) {
          const selectedRegion = regions.find(r => r.id.toString() === config.region);
          if (selectedRegion) regionParam = selectedRegion.name;

          const selectedGrade = gradeLevels.find(g => g.id.toString() === config.gradeLevel);
          if (selectedGrade) gradeParam = selectedGrade.name;

          const selectedStream = streams.find(s => s.id.toString() === config.stream);
          if (selectedStream) streamParam = selectedStream.name;
        }

        // Use region, grade, and stream to fetch subjects, including curriculum toggle state
        const subjects = await getSubjectsFor(
          regionParam,
          gradeParam,
          streamParam,
          config.useEthiopianCurriculum
        );

        // Map accordingly to avoid [object Object] or undefined.
        setAvailableSubjects(subjects.map((s: any) => s.name || s));

      } catch (err) {
        console.error('Failed to load subjects:', err);
        setAvailableSubjects([]);
      } finally {
        setIsSubjectsLoading(false);
      }
    };

    loadSubjects();
  }, [config.gradeLevel, config.stream, config.region, config.useEthiopianCurriculum, gradeLevels, regions, streams, allSubjects, getSubjectsFor]);

  const handleConfigUpdate = (updates: Partial<LessonConfig>) => {
    const newConfig = { ...config, ...updates };
    setConfig(newConfig);
    onConfigChange(newConfig);
  };

  const handleAddObjective = () => {
    handleConfigUpdate({
      objectives: [...config.objectives, ''],
    });
  };

  const handleRemoveObjective = (index: number) => {
    handleConfigUpdate({
      objectives: config.objectives.filter((_, i) => i !== index),
    });
  };

  const handleObjectiveChange = (index: number, value: string) => {
    const newObjectives = [...config.objectives];
    newObjectives[index] = value;
    handleConfigUpdate({ objectives: newObjectives });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Validate Chapter OR Topic
    if (!config.gradeLevel || !config.subject || (!config.chapter && !config.topic)) {
      alert('Please fill in Grade Level, Subject, and either Chapter or Topic');
      return;
    }

    // STRICT MODE: Validate Input for Ethiopian Curriculum
    if (config.useEthiopianCurriculum) {
      const textInput = config.chapter || config.topic;

      // Check for non-English characters (ASCII check)
      // This blocks Amharic, Afan Oromo (if using extended chars), etc.
      if (/[^\x00-\x7F]/.test(textInput)) {
        alert("When using Ethiopian Curriculum, please use English for Chapter/Topic names. Our AI models are currently optimized for English documents.");
        return;
      }

      // Check for meaningless input (too short or just symbols)
      if (textInput.trim().length < 3 || /^[^a-zA-Z0-9]+$/.test(textInput)) {
        alert("Please enter a valid, meaningful Chapter or Topic name (at least 3 characters).");
        return;
      }
    }

    // Resolve IDs to Names for RAG compatibility
    const resolvedConfig = { ...config };

    // Default Topic to Chapter if empty (prevents "lesson on [empty]" issues)
    if (!resolvedConfig.topic || resolvedConfig.topic.trim() === '') {
      resolvedConfig.topic = resolvedConfig.chapter;
    }

    if (config.useEthiopianCurriculum) {
      const selectedGrade = gradeLevels.find(g => g.id.toString() === config.gradeLevel);
      if (selectedGrade) resolvedConfig.gradeLevel = selectedGrade.name;

      const selectedRegion = regions.find(r => r.id.toString() === config.region);
      if (selectedRegion) resolvedConfig.region = selectedRegion.name;

      const selectedStream = streams.find(s => s.id.toString() === config.stream);
      if (selectedStream) resolvedConfig.stream = selectedStream.name;
    }

    await onGenerateLesson(resolvedConfig);
  };

  return (
    <div className="grid lg:grid-cols-3 gap-8">
      {/* Main Form Section - Spans 2 Columns */}
      <div className="lg:col-span-2 bg-white/90 dark:bg-slate-800/90 backdrop-blur-xl rounded-2xl shadow-xl border border-white/20 dark:border-gray-700 overflow-hidden">

        {/* Helper Header */}
        <div className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/30 dark:to-purple-900/30 px-8 py-6 border-b border-indigo-100 dark:border-indigo-800/50">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <SparklesIcon className="w-6 h-6 text-indigo-500" />
            Configurator
          </h2>
          <p className="text-gray-600 dark:text-gray-300 mt-1">Customize your AI-generated lesson content.</p>
        </div>

        <div className="p-8">
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Ethiopian Curriculum Toggle */}
            <div className="p-5 bg-indigo-50/50 dark:bg-indigo-900/20 rounded-xl border border-indigo-100 dark:border-indigo-800/50 transition-all hover:shadow-md">
              <ToggleSwitch
                isEnabled={config.useEthiopianCurriculum}
                onToggle={() =>
                  handleConfigUpdate({
                    useEthiopianCurriculum: !config.useEthiopianCurriculum,
                  })
                }
                label="Use Ethiopian Curriculum"
              />
              <p className="text-xs text-indigo-600 dark:text-indigo-300 mt-2 pl-16">
                Aligns content with national standards and textbooks.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Region Selection */}
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700 dark:text-gray-200">Region</label>
                <div className="relative">
                  <select
                    value={config.region}
                    onChange={(e) =>
                      handleConfigUpdate({
                        region: e.target.value,
                        subject: '',
                      })
                    }
                    className="w-full px-4 py-3 rounded-xl bg-gray-50/50 dark:bg-slate-900/50 border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none appearance-none"
                  >
                    <option value="">Select Region...</option>
                    {regions.map((r) => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </select>
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">▼</div>
                </div>
              </div>

              {/* Grade Level */}
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700 dark:text-gray-200">Grade Level <span className="text-red-500">*</span></label>
                <div className="relative">
                  <select
                    value={config.gradeLevel}
                    onChange={(e) =>
                      handleConfigUpdate({
                        gradeLevel: e.target.value,
                        stream: '',
                        subject: '',
                      })
                    }
                    className="w-full px-4 py-3 rounded-xl bg-gray-50/50 dark:bg-slate-900/50 border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none appearance-none"
                  >
                    <option value="">Select Grade</option>
                    {gradeLevels.map((grade) => (
                      <option key={grade.id} value={grade.id}>{grade.name}</option>
                    ))}
                  </select>
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">▼</div>
                </div>
              </div>

              {/* Stream */}
              {streamRequired && (
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700 dark:text-gray-200">Stream</label>
                  <div className="relative">
                    <select
                      value={config.stream}
                      onChange={(e) =>
                        handleConfigUpdate({ stream: e.target.value, subject: '' })
                      }
                      className="w-full px-4 py-3 rounded-xl bg-gray-50/50 dark:bg-slate-900/50 border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none appearance-none"
                    >
                      <option value="">Select Stream</option>
                      {streams.map((stream) => (
                        <option key={stream.id} value={stream.id}>{stream.name}</option>
                      ))}
                    </select>
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">▼</div>
                  </div>
                </div>
              )}

              {/* Subject */}
              <div className={`space-y-2 ${streamRequired ? '' : 'md:col-span-2'}`}>
                <label className="text-sm font-bold text-gray-700 dark:text-gray-200">Subject <span className="text-red-500">*</span></label>
                <div className="relative">
                  <select
                    value={config.subject}
                    onChange={(e) => handleConfigUpdate({ subject: e.target.value })}
                    disabled={
                      !config.gradeLevel ||
                      (streamRequired && !config.stream) ||
                      isSubjectsLoading
                    }
                    className="w-full px-4 py-3 rounded-xl bg-gray-50/50 dark:bg-slate-900/50 border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none appearance-none disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="">
                      {!config.gradeLevel
                        ? 'Select grade first'
                        : streamRequired && !config.stream
                          ? 'Select stream first'
                          : isSubjectsLoading
                            ? 'Loading subjects...'
                            : availableSubjects.length === 0
                              ? 'No subjects found'
                              : 'Select Subjects'}
                    </option>
                    {availableSubjects.map((subject) => (
                      <option key={subject} value={subject}>{subject}</option>
                    ))}
                  </select>
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">▼</div>
                </div>
              </div>
            </div>

            <div className="border-t border-gray-100 dark:border-gray-700 pt-6"></div>

            {/* Topic & Chapter */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700 dark:text-gray-200">
                  Chapter / Unit <span className="text-red-500">*</span>
                </label>

                {config.useEthiopianCurriculum ? (
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type="text"
                          value={config.chapter}
                          onChange={(e) => handleConfigUpdate({ chapter: e.target.value })}
                          disabled={!!config.topic}
                          placeholder={config.topic ? "Locked: using Topic" : "e.g. Chapter 3"}
                          className={`w-full px-4 py-3 rounded-xl border ${theme === 'dark'
                            ? 'bg-gray-700/50 border-gray-600 text-white placeholder-gray-400'
                            : 'bg-gray-50/50 border-gray-200 text-gray-900 placeholder-gray-400'
                            } focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none disabled:opacity-60 disabled:cursor-not-allowed`}
                        />
                        {config.chapter && !config.topic && (
                          <button
                            type="button"
                            onClick={() => handleConfigUpdate({ chapter: '' })}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                            title="Clear Chapter"
                          >
                            <XCircleIcon className="w-5 h-5" />
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!config.gradeLevel || !config.subject) {
                            alert("Please select Grade and Subject first.");
                            return;
                          }

                          setIsExtractingChapters(true);
                          setExtractionError(null);
                          setExtractedChapters([]);

                          try {
                            let regionName = config.region;
                            // Try to resolve region name if it's an ID
                            if (regionName && /^\d+$/.test(regionName)) {
                              const r = regions.find(reg => reg.id.toString() === regionName);
                              if (r) regionName = r.name;
                            }

                            let gradeName = config.gradeLevel;
                            if (gradeName && /^\d+$/.test(gradeName)) {
                              const g = gradeLevels.find(gl => gl.id.toString() === gradeName);
                              if (g) gradeName = g.name;
                            }

                            const result = await apiService.extractChapters({
                              grade_level: gradeName,
                              subject: config.subject,
                              stream: config.stream,
                              region: regionName
                            });

                            if (result.chapters && result.chapters.length > 0) {
                              setExtractedChapters(result.chapters);
                              setShowExtractedContent(true);
                            } else {
                              setExtractionError("No chapters found for this configuration.");
                            }
                          } catch (err: any) {
                            console.error("Link scan failed", err);
                            setExtractionError("Failed to scan for chapters. Please enter manually.");
                          } finally {
                            setIsExtractingChapters(false);
                          }
                        }}
                        disabled={isExtractingChapters || !config.gradeLevel || !config.subject || !!config.topic}
                        className="px-4 py-2 bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 rounded-xl hover:bg-indigo-200 dark:hover:bg-indigo-900/60 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center min-w-[4rem]"
                        title="Scan for available chapters"
                      >
                        {isExtractingChapters ? (
                          <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <BookOpenIcon className="w-5 h-5" />
                        )}
                      </button>
                    </div>

                    {showExtractedContent && extractedChapters.length > 0 && (
                      <div className="relative animate-fade-in-down">
                        <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                          <ChevronDownIcon className="w-4 h-4 text-gray-500" />
                        </div>
                        <select
                          onChange={(e) => {
                            if (e.target.value) {
                              handleConfigUpdate({
                                chapter: e.target.value,
                                topic: extractedChapters.find(c => c.number.toString() === e.target.value)?.title || config.topic
                              });
                              setShowExtractedContent(false);
                            }
                          }}
                          className="w-full appearance-none px-4 py-2 pr-8 text-sm bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800 rounded-lg text-indigo-900 dark:text-indigo-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          defaultValue=""
                        >
                          <option value="" disabled>Select a scanned chapter...</option>
                          {extractedChapters.map((c, idx) => (
                            <option key={idx} value={c.number}>
                              {c.label || `Chapter ${c.number}`}: {c.title}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {extractionError && (
                      <p className="text-xs text-red-500 dark:text-red-400 mt-1">{extractionError}</p>
                    )}
                  </div>
                ) : (
                  <div className="relative">
                    <input
                      type="text"
                      value={config.chapter}
                      onChange={(e) => handleConfigUpdate({ chapter: e.target.value })}
                      disabled={!!config.topic}
                      placeholder={config.topic ? "Locked: using Topic" : "e.g. Chapter 3"}
                      className={`w-full px-4 py-3 rounded-xl border ${theme === 'dark'
                        ? 'bg-gray-700/50 border-gray-600 text-white placeholder-gray-400'
                        : 'bg-gray-50/50 border-gray-200 text-gray-900 placeholder-gray-400'
                        } focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none disabled:opacity-60 disabled:cursor-not-allowed`}
                    />
                    {config.chapter && !config.topic && (
                      <button
                        type="button"
                        onClick={() => handleConfigUpdate({ chapter: '' })}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                        title="Clear Chapter"
                      >
                        <XCircleIcon className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700 dark:text-gray-200">
                  Topic/Title <span className="text-xs font-normal text-gray-500">(Optional)</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={config.topic}
                    onChange={(e) => handleConfigUpdate({ topic: e.target.value })}
                    disabled={!!config.chapter}
                    placeholder={config.chapter ? "Locked: using Chapter" : "e.g. Photosynthesis"}
                    className={`w-full px-4 py-3 rounded-xl border ${theme === 'dark'
                      ? 'bg-gray-700/50 border-gray-600 text-white placeholder-gray-400'
                      : 'bg-gray-50/50 border-gray-200 text-gray-900 placeholder-gray-400'
                      } focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none disabled:opacity-60 disabled:cursor-not-allowed`}
                  />
                  {config.topic && !config.chapter && (
                    <button
                      type="button"
                      onClick={() => handleConfigUpdate({ topic: '' })}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                      title="Clear Topic"
                    >
                      <XCircleIcon className="w-5 h-5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Duration & Objectives */}
            <div className="space-y-4">
              <div>
                <label className="text-sm font-bold text-gray-700 dark:text-gray-200 mb-2 block">
                  Duration: <span className="text-indigo-600 dark:text-indigo-400">{config.duration} min</span>
                </label>
                <input
                  type="range"
                  min="15"
                  max="180"
                  step="5"
                  value={config.duration}
                  onChange={(e) => handleConfigUpdate({ duration: parseInt(e.target.value) })}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700 accent-indigo-600"
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>15m</span>
                  <span>180m</span>
                </div>
              </div>

            </div>


        {/* Generate Button */}
        <div className="pt-4">
          <button
            type="submit"
            disabled={isLoading || (!config.chapter && !config.topic) || !config.gradeLevel || !config.subject}
            className="w-full py-4 bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-xl font-bold text-lg shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/50 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
          >
            {isLoading ? 'Generating Note...' : 'Generate Note'}
          </button>
        </div>
      </form>
    </div>
      </div >

  {/* Right Column - Social Proof & Tips */ }
  < div className = "space-y-6" >
    {/* Pro Card */ }
    < div className = "bg-gradient-to-br from-indigo-600 to-purple-700 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden" >
          <div className="absolute top-0 right-0 w-32 h-32 bg-white opacity-10 rounded-full blur-2xl -mr-10 -mt-10"></div>

          <h3 className="text-xl font-bold mb-2">Did you know?</h3>
          <p className="text-indigo-100 text-sm leading-relaxed mb-4">
            AI-generated lessons that use <strong>Ethiopian Curriculum</strong> alignment see a <strong>40% increase</strong> in student engagement scores.
          </p>
          <div className="flex items-center gap-2 text-xs font-semibold bg-white/20 px-3 py-1.5 rounded-lg w-fit">
            <SparklesIcon className="w-4 h-4" /> Pro Tip
          </div>
        </div >

  {/* Stats Card */ }
  < div className = "bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl rounded-2xl p-6 border border-white/20 dark:border-gray-700 shadow-lg" >
          <h4 className="font-bold text-gray-900 dark:text-white mb-4 uppercase text-xs tracking-wider">Community Stats</h4>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-gray-600 dark:text-gray-400 text-sm">Active Teachers</span>
              <span className="font-bold text-gray-900 dark:text-white">5,204</span>
            </div>
            <div className="w-full bg-gray-100 dark:bg-gray-700 h-1.5 rounded-full overflow-hidden">
              <div className="bg-green-500 h-full w-[75%]"></div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-gray-600 dark:text-gray-400 text-sm">Lessons Generated</span>
              <span className="font-bold text-gray-900 dark:text-white">128k+</span>
            </div>
            <div className="w-full bg-gray-100 dark:bg-gray-700 h-1.5 rounded-full overflow-hidden">
              <div className="bg-indigo-500 h-full w-[90%]"></div>
            </div>
          </div>
        </div >

  {/* Sunset Graphic */ }
  < div className = "rounded-2xl overflow-hidden shadow-lg border border-white/10 dark:border-gray-700 aspect-[9/16] relative group" >
          <img
            src="/sunset.jpg"
            alt="Sunset"
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-60"></div>
          <div className="absolute bottom-4 left-6 text-white">
            <p className="font-bold text-lg">Dream Big</p>
            <p className="text-xs opacity-90">Unlock your potential today.</p>
          </div>
        </div >
      </div >
    </div >
  );
};

export default EnhancedLessonConfigForm;
