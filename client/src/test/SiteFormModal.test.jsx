import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import SiteFormModal from '../pages/SiteFormModal';

describe('SiteFormModal Component', () => {
  it('does not render when isOpen is false', () => {
    const { container } = render(
      <SiteFormModal isOpen={false} onClose={vi.fn()} onSubmit={vi.fn()} />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders form fields correctly when open', () => {
    render(
      <SiteFormModal isOpen={true} onClose={vi.fn()} onSubmit={vi.fn()} />
    );

    expect(screen.getByPlaceholderText(/My Portfolio API/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/https:\/\/my-app\.onrender\.com/i)).toBeInTheDocument();
    expect(screen.getByText(/5 min/i)).toBeInTheDocument();
    expect(screen.getByText(/10 min/i)).toBeInTheDocument();
    expect(screen.getByText(/14 min/i)).toBeInTheDocument();
  });

  it('submits site data with configured interval and name', async () => {
    const mockSubmit = vi.fn().mockResolvedValue({});
    const mockClose = vi.fn();

    render(
      <SiteFormModal isOpen={true} onClose={mockClose} onSubmit={mockSubmit} />
    );

    fireEvent.change(screen.getByPlaceholderText(/My Portfolio API/i), {
      target: { value: 'Production App' },
    });
    fireEvent.change(screen.getByPlaceholderText(/https:\/\/my-app\.onrender\.com/i), {
      target: { value: 'https://production-app.onrender.com' },
    });

    // Select 14 min interval
    fireEvent.click(screen.getByText(/14 min/i));

    // Submit form
    fireEvent.click(screen.getByRole('button', { name: /add site/i }));

    await waitFor(() => {
      expect(mockSubmit).toHaveBeenCalledWith({
        name: 'Production App',
        url: 'https://production-app.onrender.com',
        interval_min: 14,
        active_from: null,
        active_to: null,
      });
      expect(mockClose).toHaveBeenCalled();
    });
  });

  it('displays submission error message if API fails', async () => {
    const mockSubmit = vi.fn().mockRejectedValue(new Error('Site quota exceeded (max 5)'));

    render(
      <SiteFormModal isOpen={true} onClose={vi.fn()} onSubmit={mockSubmit} />
    );

    fireEvent.change(screen.getByPlaceholderText(/My Portfolio API/i), {
      target: { value: 'Test Site' },
    });
    fireEvent.change(screen.getByPlaceholderText(/https:\/\/my-app\.onrender\.com/i), {
      target: { value: 'https://test.com' },
    });

    fireEvent.click(screen.getByRole('button', { name: /add site/i }));

    await waitFor(() => {
      expect(screen.getByText('Site quota exceeded (max 5)')).toBeInTheDocument();
    });
  });

  it('blocks duplicate URL submission and displays friendly warning', async () => {
    const mockSubmit = vi.fn();
    const existingSites = [
      { id: '1', name: 'Study Tracker', url: 'https://study-tracker-dipesh.onrender.com/' },
    ];

    render(
      <SiteFormModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={mockSubmit}
        existingSites={existingSites}
      />
    );

    fireEvent.change(screen.getByPlaceholderText(/My Portfolio API/i), {
      target: { value: 'College' },
    });
    // Add identical URL without trailing slash
    fireEvent.change(screen.getByPlaceholderText(/https:\/\/my-app\.onrender\.com/i), {
      target: { value: 'https://study-tracker-dipesh.onrender.com' },
    });

    fireEvent.click(screen.getByRole('button', { name: /add site/i }));

    await waitFor(() => {
      expect(mockSubmit).not.toHaveBeenCalled();
      expect(
        screen.getByText(/You are already monitoring this URL under the name "Study Tracker"/i)
      ).toBeInTheDocument();
    });
  });
});
