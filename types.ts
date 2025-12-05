export interface Message {
  id: string;
  role: 'user' | 'model' | 'system';
  content: string;
  timestamp: number;
  isLoading?: boolean;
}

export interface UploadedFile {
  name: string;
  type: string;
  size: number;
  data: string; // Base64 string
}

export interface ChatState {
  file: UploadedFile | null;
  messages: Message[];
  isTyping: boolean;
}