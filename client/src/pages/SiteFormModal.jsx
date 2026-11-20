import React, { useState, useEffect } from 'react';
import Modal from '../components/ui/Modal';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { AlertCircle, Info } from 'lucide-react';

export default function SiteFormModal({ isOpen, onClose, onSubmit, editSite = null }) {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [intervalMin, setIntervalMin] = useState(10);
  const [enableHours, setEnableHours] = useState(false);
  const [activeFrom, setActiveFrom] = useState('08:00');
  const [activeTo, setActiveTo] = useState('22:00');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (editSite) {
      setName(editSite.name || '');
      setUrl(editSite.url || '');
      setIntervalMin(editSite.interval_min || 10);
      if (editSite.active_from && editSite.active_to) {
        setEnableHours(true);
        setActiveFrom(editSite.active_from);
        setActiveTo(editSite.active_to);
      } else {
        setEnableHours(false);
      }
    } else {
      setName('');
      setUrl('');
      setIntervalMin(10);
      setEnableHours(false);
      setActiveFrom('08:00');
      setActiveTo('22:00');
    }
    setError('');
  }, [editSite, isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const payload = {
      name: name.trim(),
      url: url.trim(),
      interval_min: Number(intervalMin),
      active_from: enableHours ? activeFrom : null,
      active_to: enableHours ? activeTo : null,
    };

    try {
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save site.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editSite ? 'Edit site' : 'Add site'}
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-left">
        {error && (
          <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg text-rose-500 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <div className="leading-snug">{error}</div>
          </div>
        )}

        {/* Site Name */}
        <Input
          label="Site name"
          required
          placeholder="e.g. My Portfolio API"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        {/* Target URL */}
        <div>
          <Input
            label="Website URL"
            type="url"
            required
            placeholder="https://my-app.onrender.com"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          {editSite && (
            <p className="text-[11px] text-amber-500 mt-1 flex items-center gap-1">
              <Info className="w-3 h-3" /> Changing URL requires re-verifying ownership.
            </p>
          )}
        </div>

        {/* Ping Interval Segmented Control */}
        <div>
          <label className="block text-xs font-medium text-[var(--text-muted)] mb-1.5">
            Ping interval
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { val: 5, label: '5 min', desc: 'Active' },
              { val: 10, label: '10 min', desc: 'Recommended' },
              { val: 14, label: '14 min', desc: 'Standard' },
            ].map((opt) => (
              <button
                type="button"
                key={opt.val}
                onClick={() => setIntervalMin(opt.val)}
                className={`p-2.5 rounded-lg border text-center transition-colors ${
                  intervalMin === opt.val
                    ? 'border-emerald-500 bg-emerald-500/10 text-[var(--text)] font-medium'
                    : 'border-[var(--border)] bg-[var(--surface-hover)] text-[var(--text-muted)] hover:border-[var(--text-muted)]'
                }`}
              >
                <div className="text-xs font-medium">{opt.label}</div>
                <div className="text-[10px] opacity-75">{opt.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Active Hours */}
        <div className="pt-2 border-t border-[var(--border)]">
          <label className="flex items-center justify-between cursor-pointer">
            <div>
              <span className="text-xs font-medium text-[var(--text)] block">Custom active hours</span>
              <span className="text-[11px] text-[var(--text-muted)]">Only ping during specific hours to save runtime</span>
            </div>
            <input
              type="checkbox"
              checked={enableHours}
              onChange={(e) => setEnableHours(e.target.checked)}
              className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
            />
          </label>

          {enableHours && (
            <div className="grid grid-cols-2 gap-3 mt-3 p-3 bg-[var(--surface-hover)] rounded-lg border border-[var(--border)]">
              <div>
                <label className="block text-[11px] text-[var(--text-muted)] mb-1">Start time</label>
                <input
                  type="time"
                  value={activeFrom}
                  onChange={(e) => setActiveFrom(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[var(--surface)] border border-[var(--border)] rounded-md text-[var(--text)] text-xs focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--text-muted)] mb-1">End time</label>
                <input
                  type="time"
                  value={activeTo}
                  onChange={(e) => setActiveTo(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[var(--surface)] border border-[var(--border)] rounded-md text-[var(--text)] text-xs focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-4 border-t border-[var(--border)]">
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" disabled={loading}>
            {loading ? 'Saving...' : editSite ? 'Save changes' : 'Add site'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
