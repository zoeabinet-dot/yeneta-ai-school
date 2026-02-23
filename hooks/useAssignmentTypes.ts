import { useState, useEffect } from 'react';
import { apiService } from '../services/apiService';

export interface AssignmentTypeOption {
    value: string;
    label: string;
}

// Hardcoded fallback so dropdowns are never empty (matches seeded DB values)
const FALLBACK_ASSIGNMENT_TYPES: AssignmentTypeOption[] = [
    { value: 'essay', label: 'Essay' },
    { value: 'examination', label: 'Examination' },
    { value: 'project', label: 'Project' },
    { value: 'group_work', label: 'Group Work' },
    { value: 'lab_report', label: 'Lab Report' },
    { value: 'presentation', label: 'Presentation' },
    { value: 'homework', label: 'Homework' },
    { value: 'creative_writing', label: 'Creative Writing' },
    { value: 'critical_analysis', label: 'Critical Analysis' },
];

const FALLBACK_EXAM_TYPES: AssignmentTypeOption[] = [
    { value: 'Mid-Term', label: 'Mid-Term' },
    { value: 'Final', label: 'Final' },
    { value: 'Quiz', label: 'Quiz' },
    { value: 'Unit Test', label: 'Unit Test' },
    { value: 'Mock Exam', label: 'Mock Exam' },
    { value: 'Entrance Exam', label: 'Entrance Exam' },
];

export const useAssignmentTypes = () => {
    const [types, setTypes] = useState<AssignmentTypeOption[]>(FALLBACK_ASSIGNMENT_TYPES);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchTypes = async () => {
            try {
                const data = await apiService.getAssignmentTypes();
                // Only use API data if it's non-empty; otherwise keep fallback
                if (data && data.length > 0) {
                    setTypes(data);
                }
            } catch (err) {
                setError('Failed to load assignment types');
                console.error('useAssignmentTypes: API failed, using fallback types', err);
                // Fallback is already set as initial state
            } finally {
                setIsLoading(false);
            }
        };

        fetchTypes();
    }, []);

    return { types, isLoading, error };
};

export const useExamTypes = () => {
    const [types, setTypes] = useState<AssignmentTypeOption[]>(FALLBACK_EXAM_TYPES);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchTypes = async () => {
            try {
                const data = await apiService.getExamTypes();
                if (data && data.length > 0) {
                    setTypes(data);
                }
            } catch (err) {
                setError('Failed to load exam types');
                console.error('useExamTypes: API failed, using fallback types', err);
            } finally {
                setIsLoading(false);
            }
        };

        fetchTypes();
    }, []);

    return { types, isLoading, error };
};

