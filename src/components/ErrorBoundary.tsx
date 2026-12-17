import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let readable = 'เกิดข้อผิดพลาดในการเชื่อมต่อระบบ กรุณารีเฟรชหน้าเว็บหรือลองใหม่อีกครั้ง';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed?.error?.includes('Missing or insufficient permissions')) {
        readable = 'บัญชีของท่านไม่มีสิทธิ์เข้าถึงข้อมูลส่วนนี้ หรือสิทธิ์การเข้าถึงถูกจำกัดตามนโยบายความปลอดภัย';
      } else if (parsed?.error?.includes('Quota exceeded')) {
        readable = 'โควต้าการใช้งานฐานข้อมูลประจำวันเต็มชั่วคราว กรุณาลองใหม่อีกครั้งในวันถัดไป';
      }
    } catch {
      if (error.message) {
        readable = error.message;
      }
    }
    return { hasError: true, errorMessage: readable };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('LNT Care ErrorBoundary caught error:', error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center px-6 py-12">
          <div className="max-w-lg w-full bg-white border border-[#E5E2DA] rounded-xl p-8 text-center">
            <div className="w-12 h-12 rounded-full bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center mx-auto mb-5">
              <AlertTriangle className="w-6 h-6" aria-hidden="true" />
            </div>
            <h1 className="text-xl font-semibold text-[#1C1917] mb-2">
              ระบบขัดข้องชั่วคราว
            </h1>
            <p className="text-sm text-[#57534E] leading-relaxed mb-6">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1B365D] rounded-lg hover:bg-[#142947] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              โหลดหน้าเว็บใหม่
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
