export interface ChangedFile {
  filepath: string;
  status: string;
  additions: number;
  deletions: number;
  patch: string;
}

export interface CodeContext {
  summary: string;
  impacts: string[];
  dependency_map: Record<string, string[]>;
}

export interface ReviewComment {
  file_path: string;
  line_number: number;
  severity: 'critical' | 'warning' | 'info';
  category: string;
  title: string;
  description: string;
  suggestion: string;
  validation_status?: 'approved' | 'modified' | 'removed';
  validation_feedback?: string;
}

export interface ExecutionTrace {
  timestamp: string;
  agent: string;
  action: string;
  message: string;
  duration_seconds: number;
  data?: any;
}

export interface LogEntry {
  message: string;
  agent: string;
  level: 'info' | 'success' | 'warning' | 'error';
}
