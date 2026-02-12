import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Trash2 } from 'lucide-react';

interface Props {
    children: ReactNode;
}

interface State {
    hasError: boolean;
    error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
    public state: State = {
        hasError: false,
        error: null
    };

    public static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error };
    }

    public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error("Uncaught error:", error, errorInfo);
    }

    private handleReset = () => {
        // Clear all local storage to fix corrupt state
        localStorage.clear();
        // Reload the app
        window.location.href = '/';
    };

    public render() {
        if (this.state.hasError) {
            return (
                <div className="fixed inset-0 bg-slate-50 flex flex-col items-center justify-center p-6 text-center z-[9999]">
                    <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mb-6 animate-bounce">
                        <AlertTriangle className="text-red-500" size={40} />
                    </div>
                    <h1 className="text-2xl font-black text-gray-900 mb-2">عذراً، حدث خطأ ما</h1>
                    <p className="text-gray-500 mb-8 max-w-xs">
                        يبدو أن هناك مشكلة في تحميل التطبيق. يرجى محاولة إعادة التشغيل أو مسح البيانات.
                    </p>

                    <div className="space-y-3 w-full max-w-xs">
                        <button
                            onClick={() => window.location.reload()}
                            className="w-full py-3 bg-purple-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-purple-200 active:scale-95 transition-transform"
                        >
                            <RefreshCw size={18} />
                            إعادة المحاولة
                        </button>

                        <button
                            onClick={this.handleReset}
                            className="w-full py-3 bg-white border border-red-200 text-red-500 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-red-50 active:scale-95 transition-transform"
                        >
                            <Trash2 size={18} />
                            إصلاح المشكلة (مسح البيانات)
                        </button>
                    </div>

                    <div className="mt-8 p-4 bg-gray-100 rounded-xl text-left dir-ltr w-full max-w-md overflow-hidden">
                        <p className="text-[10px] font-mono text-gray-500 break-all">
                            {this.state.error?.toString()}
                        </p>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}
