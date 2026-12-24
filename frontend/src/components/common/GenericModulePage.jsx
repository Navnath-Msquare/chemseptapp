import React from 'react';
import Layout from '../../components/layout/Layout';
import { Download, Plus, FileText } from 'lucide-react';

export default function GenericModulePage({ 
  title, 
  description, 
  category, 
  onExportCSV,
  onExportPDF, 
  onAddNew, 
  addNewLabel = '+ Add New',
  showActions = true,
  children 
}) {
  return (
    <Layout title={title}>
      <div className="space-y-6">
        {/* Module Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
          <div>
            <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">{category}</span>
            <h2 className="text-xl font-bold text-gray-800">{title}</h2>
            <p className="text-xs text-gray-500 mt-0.5">{description}</p>
          </div>
          {showActions && (
            <div className="flex flex-wrap items-center gap-2">
              {onExportCSV && (
                <button
                  onClick={onExportCSV}
                  className="flex items-center space-x-1.5 px-3 py-2 text-xs font-semibold text-gray-700 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-xl transition shadow-xs"
                  title="Export data to CSV format"
                >
                  <Download size={14} className="text-gray-500" />
                  <span>Export CSV</span>
                </button>
              )}
              {onExportPDF && (
                <button
                  onClick={onExportPDF}
                  className="flex items-center space-x-1.5 px-3 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition shadow-xs"
                  title="Export styled corporate PDF report"
                >
                  <FileText size={14} className="text-rose-600" />
                  <span>Export PDF</span>
                </button>
              )}
              {onAddNew && (
                <button
                  onClick={onAddNew}
                  className="flex items-center space-x-1.5 px-4 py-2 text-xs font-bold text-white bg-[#0a192f] hover:bg-[#112a45] rounded-xl shadow-md transition"
                >
                  <Plus size={14} />
                  <span>{addNewLabel}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Content Box */}
        {children ? (
          children
        ) : (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 text-center">
            <div className="max-w-md mx-auto space-y-3">
              <div className="w-12 h-12 bg-blue-50 text-[#0a192f] rounded-full flex items-center justify-center mx-auto text-xl font-bold">
                ✓
              </div>
              <h3 className="text-base font-bold text-gray-800">{title} Ready</h3>
              <p className="text-xs text-gray-500">
                Connected to ChemSepT API endpoints. Real-time synchronisation active.
              </p>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
