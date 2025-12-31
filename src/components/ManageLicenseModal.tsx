import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { getApiBaseUrl } from '../utils/api';
import { getGSTRate, getGSTLabel } from '../utils/gst';

interface ManageLicenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  purchaseId: string;
  onSuccess: () => void;
  type?: 'purchase' | 'sale';
}

function ManageLicenseModal({ isOpen, onClose, purchaseId, onSuccess, type = 'purchase' }: ManageLicenseModalProps) {
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && purchaseId) {
      fetchData();
    } else {
      setData(null);
      setError(null);
    }
  }, [isOpen, purchaseId, type]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const endpoint = type === 'purchase' ? '/licenses' : '/sales';
      const response = await fetch(`${getApiBaseUrl()}${endpoint}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });
      const result = await response.json();
      if (!result.success) throw new Error(result.error || `Failed to fetch ${type}`);
      
      const targetItem = result.data.find((item: any) => String(item.id) === String(purchaseId));
      if (!targetItem) throw new Error(`${type === 'purchase' ? 'License' : 'Sale'} not found`);
      setData(targetItem);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0
    }).format(amount);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg p-6 w-full max-w-md overflow-auto max-h-[90vh] shadow-xl">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-gray-800">Manage {type === 'purchase' ? 'License' : 'Sale'}</h2>
          <button onClick={onClose} type="button" className="text-gray-500 hover:text-gray-700 p-1 rounded-full hover:bg-gray-100 transition-colors">
            <X className="h-6 w-6" />
          </button>
        </div>

        {error && <div className="bg-red-50 text-red-700 p-3 rounded-md mb-4 border border-red-200">{error}</div>}

        {data && (
          <div className="space-y-5 text-left">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700">Invoice Number</label>
                <p className="mt-1 text-sm text-gray-900 bg-gray-50 p-2 rounded border">{data.invoice_no || 'N/A'}</p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700">{type === 'purchase' ? 'Vendor' : 'Client'}</label>
                <p className="mt-1 text-sm text-gray-900 bg-gray-50 p-2 rounded border">{type === 'purchase' ? data.vendor : data.client_name}</p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700">Item Name</label>
                <p className="mt-1 text-sm text-gray-900 bg-gray-50 p-2 rounded border">{data.tool_name}</p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700">{type === 'purchase' ? 'Purchase' : 'Sale'} Quantity</label>
                <p className="mt-1 text-sm text-gray-900 bg-gray-50 p-2 rounded border">{data.quantity || data.purchased_quantity}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700">{type === 'purchase' ? 'Purchase' : 'Sale'} Date</label>
                  <p className="mt-1 text-sm text-gray-900 bg-gray-50 p-2 rounded border">
                    {new Date(type === 'purchase' ? data.purchase_date : data.sale_date).toLocaleDateString('en-IN')}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700">Expiration Date</label>
                  <p className="mt-1 text-sm text-gray-900 bg-gray-50 p-2 rounded border">
                    {data.expiry_date || data.expiration_date ? new Date(data.expiry_date || data.expiration_date).toLocaleDateString('en-IN') : 'N/A'}
                  </p>
                </div>
              </div>

              <div className="pt-4 mt-2">
                <h3 className="text-sm font-bold text-gray-900 mb-3 border-b pb-1 uppercase tracking-wider">{type === 'purchase' ? 'Purchase' : 'Sale'} Details (INR)</h3>
                <div className="space-y-3 bg-blue-50 p-4 rounded-lg border border-blue-100">
                  <div className="flex justify-between items-center text-sm">
                    <span className="font-medium text-gray-600">Per Unit</span>
                    <span className="font-semibold text-gray-900">
                      {formatCurrency(type === 'purchase' ? data.cost_per_user : (data.selling_amount / data.quantity))}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="font-medium text-gray-600">Subtotal</span>
                    <span className="font-semibold text-gray-900">
                      {formatCurrency(type === 'purchase' ? (data.purchase_amount || (data.cost_per_user * (data.purchased_quantity || data.quantity || 1))) : data.selling_amount)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="font-medium text-gray-600">
                      {getGSTLabel(data.gst_treatment)}
                    </span>
                    <span className="font-semibold text-gray-900">
                      {formatCurrency(type === 'purchase' ? (Number(data.purchase_gst) || (type === 'purchase' ? (Number(data.purchase_amount) || (Number(data.cost_per_user) * (Number(data.purchased_quantity) || Number(data.quantity) || 1))) * getGSTRate(data.gst_treatment) : 0)) : (Number(data.selling_gst) || (Number(data.selling_amount) * getGSTRate(data.gst_treatment))))}
                    </span>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-blue-200 text-sm">
                    <span className="font-bold text-blue-800">Total</span>
                    <span className="font-bold text-blue-800">
                      {formatCurrency(type === 'purchase' ? (Number(data.total_cost_inr) || Number(data.total_cost) || ((Number(data.purchase_amount) || (Number(data.cost_per_user) * (Number(data.purchased_quantity) || Number(data.quantity) || 1))) + (Number(data.purchase_gst) || (Number(data.purchase_amount) || (Number(data.cost_per_user) * (Number(data.purchased_quantity) || Number(data.quantity) || 1))) * getGSTRate(data.gst_treatment)))) : (Number(data.total_selling_price) || (Number(data.selling_amount) + (Number(data.selling_gst) || (Number(data.selling_amount) * getGSTRate(data.gst_treatment))))))}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ManageLicenseModal;