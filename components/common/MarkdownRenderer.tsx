import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface MarkdownRendererProps {
    content: string;
    className?: string;
}

/**
 * Advanced Markdown renderer using react-markdown and remark-gfm.
 * Supports tables, GFM task lists, and custom styling for a premium feel.
 */
const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content, className = '' }) => {
    return (
        <div className={`markdown-content w-full ${className}`}>
            <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                    // Headers
                    h1: ({ node, ...props }) => (
                        <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white mt-8 mb-4 border-b border-gray-200 dark:border-gray-700 pb-2" {...props} />
                    ),
                    h2: ({ node, ...props }) => (
                        <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mt-6 mb-3 flex items-center gap-2" {...props} />
                    ),
                    h3: ({ node, ...props }) => (
                        <h3 className="text-xl font-bold text-gray-800 dark:text-gray-200 mt-5 mb-2" {...props} />
                    ),

                    // Paragraphs
                    p: ({ node, ...props }) => (
                        <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4 text-base" {...props} />
                    ),

                    // Lists
                    ul: ({ node, ...props }) => (
                        <ul className="list-disc list-outside ml-6 space-y-2 mb-4 text-gray-700 dark:text-gray-300" {...props} />
                    ),
                    ol: ({ node, ...props }) => (
                        <ol className="list-decimal list-outside ml-6 space-y-2 mb-4 text-gray-700 dark:text-gray-300" {...props} />
                    ),
                    li: ({ node, ...props }) => (
                        <li className="pl-1" {...props} />
                    ),

                    // Blockquotes
                    blockquote: ({ node, ...props }) => (
                        <blockquote className="border-l-4 border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20 pl-4 py-3 pr-4 rounded-r-lg italic text-gray-700 dark:text-gray-300 my-4 shadow-sm" {...props} />
                    ),

                    // Code
                    code: ({ node, inline, className, children, ...props }: any) => {
                        const match = /language-(\w+)/.exec(className || '');
                        return !inline ? (
                            <div className="relative group my-4">
                                <pre className="bg-gray-900 text-gray-100 rounded-lg p-4 overflow-x-auto shadow-inner text-sm font-mono leading-normal custom-scrollbar border border-gray-700">
                                    <code className={className} {...props}>
                                        {children}
                                    </code>
                                </pre>
                            </div>
                        ) : (
                            <code className="bg-gray-100 dark:bg-gray-800 text-pink-600 dark:text-pink-400 px-1.5 py-0.5 rounded font-mono text-sm border border-gray-200 dark:border-gray-700" {...props}>
                                {children}
                            </code>
                        );
                    },

                    // Tables
                    table: ({ node, ...props }) => (
                        <div className="overflow-x-auto my-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700" {...props} />
                        </div>
                    ),
                    thead: ({ node, ...props }) => (
                        <thead className="bg-gray-50 dark:bg-slate-800" {...props} />
                    ),
                    tbody: ({ node, ...props }) => (
                        <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-200 dark:divide-gray-700" {...props} />
                    ),
                    tr: ({ node, ...props }) => (
                        <tr className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors" {...props} />
                    ),
                    th: ({ node, ...props }) => (
                        <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider" {...props} />
                    ),
                    td: ({ node, ...props }) => (
                        <td className="px-6 py-4 whitespace-normal text-sm text-gray-700 dark:text-gray-300 leading-relaxed" {...props} />
                    ),

                    // Links
                    a: ({ node, ...props }) => (
                        <a className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 underline underline-offset-2 transition-colors font-medium decoration-indigo-300/50" target="_blank" rel="noopener noreferrer" {...props} />
                    ),

                    // Horizontal Rule
                    hr: ({ node, ...props }) => (
                        <hr className="my-8 border-t border-gray-200 dark:border-gray-700" {...props} />
                    ),
                }}
            >
                {content}
            </ReactMarkdown>
        </div>
    );
};

export default MarkdownRenderer;
