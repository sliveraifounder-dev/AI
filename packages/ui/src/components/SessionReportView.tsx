
import React from 'react';

export const SessionReportView: React.FC<{ content: string }> = ({ content }) => (
    <div className="flex flex-col w-full h-full bg-white rounded-xl shadow-2xl p-6 md:p-10 overflow-y-auto">
        <h2 className="text-2xl md:text-3xl font-extrabold text-indigo-700 border-b-4 border-pink-300 pb-2 mb-6">
            Session Report: Seeds of Intention
        </h2>

        <div className="prose max-w-none text-gray-700 leading-relaxed text-sm md:text-base">
            {content.split('\n').map((line, index) => {
                if (line.startsWith('## ')) return <h3 key={index} className="text-lg md:text-xl font-bold mt-4 mb-2 text-pink-600">{line.substring(3)}</h3>;
                if (line.startsWith('* ')) return <li key={index} className="ml-6 list-disc">{line.substring(2)}</li>;
                if (line.startsWith('**')) return <p key={index} className="font-semibold mt-2">{line.replaceAll('*', '')}</p>;
                return <p key={index} className="mt-1">{line}</p>;
            })}
        </div>

        <div className="mt-8 pt-4 border-t border-gray-200 text-center text-sm text-gray-500">
            <p className="italic">This report captures your progress and is a guide for future growth.</p>
        </div>
    </div>
);
