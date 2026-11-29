import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface DataTableProps {
  children: React.ReactNode;
  footerText?: React.ReactNode;
  currentPage?: number;
  totalPages?: number;
  onPageChange?: (page: number) => void;
  className?: string;
}

export const DataTable: React.FC<DataTableProps> = ({
  children,
  footerText,
  currentPage = 1,
  totalPages = 1,
  onPageChange,
  className = "",
}) => {
  return (
    <div
      className={`bg-white dark:bg-[#112419] border border-[#E2E8F0] dark:border-emerald-900/50 rounded-2xl shadow-sm overflow-hidden ${className}`}
    >
      <div className="overflow-x-auto">{children}</div>

      {(footerText || totalPages > 1) && (
        <div className="px-5 py-3.5 border-t border-[#E2E8F0] dark:border-emerald-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#F8FAFC]/60 dark:bg-[#0E1F15]/70">
          <div className="text-xs text-[#64748B] dark:text-emerald-200/70">{footerText}</div>

          {totalPages > 1 && onPageChange && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => onPageChange(currentPage - 1)}
                aria-label="Halaman sebelumnya"
                className="w-8 h-8 rounded-full border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#112419] flex items-center justify-center text-slate-600 dark:text-emerald-200 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-emerald-950 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  type="button"
                  onClick={() => onPageChange(page)}
                  className={`w-8 h-8 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    page === currentPage
                      ? "bg-[#14532D] text-white dark:bg-[#15803D]"
                      : "bg-white dark:bg-[#112419] text-slate-700 dark:text-emerald-100 border border-[#E2E8F0] dark:border-emerald-900/60 hover:bg-[#F0FDF4] dark:hover:bg-emerald-950"
                  }`}
                >
                  {page}
                </button>
              ))}
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => onPageChange(currentPage + 1)}
                aria-label="Halaman berikutnya"
                className="w-8 h-8 rounded-full border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#112419] flex items-center justify-center text-slate-600 dark:text-emerald-200 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-emerald-950 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
