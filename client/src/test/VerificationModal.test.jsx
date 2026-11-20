import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import VerificationModal from '../components/VerificationModal';

describe('VerificationModal Component', () => {
  const mockSite = {
    id: 'site_123',
    name: 'Student API',
    url: 'https://student-api.onrender.com',
    verify_token: 'sleepnot_abc123xyz789',
    verified: false,
  };

  beforeEach(() => {
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn().mockResolvedValue(),
      },
    });
  });

  it('does not render when isOpen is false', () => {
    const { container } = render(
      <VerificationModal site={mockSite} isOpen={false} onClose={vi.fn()} onVerified={vi.fn()} />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders verification details with endpoint and token', () => {
    render(
      <VerificationModal site={mockSite} isOpen={true} onClose={vi.fn()} onVerified={vi.fn()} />
    );

    expect(screen.getByText(/Verify Site Ownership/i)).toBeInTheDocument();
    expect(screen.getByText('https://student-api.onrender.com/sleepnot-verify')).toBeInTheDocument();
    expect(screen.getByText('sleepnot_abc123xyz789')).toBeInTheDocument();
  });

  it('switches between framework code snippet tabs and displays placement guidance', () => {
    render(
      <VerificationModal site={mockSite} isOpen={true} onClose={vi.fn()} onVerified={vi.fn()} />
    );

    expect(screen.getByText(/Express\.js/i)).toBeInTheDocument();
    expect(screen.getByText(/Next\.js \(App Router\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Python \(Flask\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Python \(FastAPI\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Static \/ HTML/i)).toBeInTheDocument();
    expect(screen.getByText(/Copy AI Prompt/i)).toBeInTheDocument();

    // Default Express guidance
    expect(screen.getByText(/Open server\.js or app\.js and paste BEFORE/i)).toBeInTheDocument();

    // Click Next.js tab
    fireEvent.click(screen.getByText(/Next\.js \(App Router\)/i));
    expect(screen.getAllByText(/app\/sleepnot-verify\/route\.js/i).length).toBeGreaterThanOrEqual(1);

    // Click Flask tab
    fireEvent.click(screen.getByText(/Python \(Flask\)/i));
    expect(screen.getByText(/@app\.route\('\/sleepnot-verify'\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Open app\.py and paste ABOVE if __name__/i)).toBeInTheDocument();

    // Click Static / HTML tab
    fireEvent.click(screen.getByText(/Static \/ HTML/i));
    expect(screen.getByText(/meta name="sleepnot-verify"/i)).toBeInTheDocument();
  });

  it('handles verification trigger and error state', async () => {
    const mockVerified = vi.fn().mockRejectedValue(new Error('Endpoint returned HTTP 404'));

    render(
      <VerificationModal site={mockSite} isOpen={true} onClose={vi.fn()} onVerified={mockVerified} />
    );

    const checkBtn = screen.getByRole('button', { name: /check & verify/i });
    fireEvent.click(checkBtn);

    await waitFor(() => {
      expect(mockVerified).toHaveBeenCalledWith('site_123');
      expect(screen.getByText('Endpoint returned HTTP 404')).toBeInTheDocument();
    });
  });
});
