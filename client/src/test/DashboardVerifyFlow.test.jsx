import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { HelmetProvider } from 'react-helmet-async';
import { ThemeProvider } from '../context/ThemeContext';
import DashboardPage from '../pages/DashboardPage';
import * as api from '../services/api';

vi.mock('../services/api', () => ({
  getSites: vi.fn(),
  createSite: vi.fn(),
  updateSite: vi.fn(),
  toggleSite: vi.fn(),
  deleteSite: vi.fn(),
  verifySite: vi.fn(),
  pingSiteNow: vi.fn(),
}));

vi.mock('../components/ResponseTimeChart', () => ({
  default: () => <div data-testid="response-time-chart" />,
}));

describe('Dashboard Verification Flow', () => {
  const mockUnverifiedSite = {
    id: 'site_render_1',
    name: 'Direct Transfer',
    url: 'https://direct-transfer.onrender.com',
    interval_min: 10,
    active: 1,
    verified: 0,
    verify_token: 'sleepnot_7718c658beead047',
    uptime_24h: 100,
    recent_pings: [],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn().mockResolvedValue(),
      },
    });
  });

  const renderDashboard = () =>
    render(
      <HelmetProvider>
        <ThemeProvider>
          <DashboardPage />
        </ThemeProvider>
      </HelmetProvider>
    );

  it('fires POST /api/sites/:id/verify and updates badge to Online on success', async () => {
    api.getSites.mockResolvedValue({ sites: [mockUnverifiedSite] });
    api.verifySite.mockResolvedValue({
      message: 'Verified!',
      verified: 1,
      site: {
        ...mockUnverifiedSite,
        verified: 1,
        last_status: 200,
        status: 'online',
      },
    });

    renderDashboard();

    // Initial state: shows Unverified badge and "Verify now" button
    await waitFor(() => {
      expect(screen.getByText('Direct Transfer')).toBeInTheDocument();
      expect(screen.getByText('Unverified')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /verify now/i })).toBeInTheDocument();
    });

    // Click "Verify now" to open modal
    fireEvent.click(screen.getByRole('button', { name: /verify now/i }));

    // Modal is opened
    await waitFor(() => {
      expect(screen.getByText('Verify Site Ownership')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /check & verify/i })).toBeInTheDocument();
    });

    // Click "Check & Verify"
    fireEvent.click(screen.getByRole('button', { name: /check & verify/i }));

    // Verify verifySite API was invoked with site_render_1
    await waitFor(() => {
      expect(api.verifySite).toHaveBeenCalledWith('site_render_1');
    });

    // On success: modal is closed, and badge updates to "Online"
    await waitFor(() => {
      expect(screen.queryByText('Verify Site Ownership')).not.toBeInTheDocument();
      expect(screen.getByText('Online')).toBeInTheDocument();
    });
  });

  it('keeps modal open and displays red error banner when verifySite fails', async () => {
    api.getSites.mockResolvedValue({ sites: [mockUnverifiedSite] });
    api.verifySite.mockRejectedValue(new Error('Verification endpoint returned HTTP 404. Expected HTTP 200 with verify token.'));

    renderDashboard();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /verify now/i })).toBeInTheDocument();
    });

    // Open modal
    fireEvent.click(screen.getByRole('button', { name: /verify now/i }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /check & verify/i })).toBeInTheDocument();
    });

    // Click "Check & Verify"
    fireEvent.click(screen.getByRole('button', { name: /check & verify/i }));

    // Modal stays open and displays the exact backend error message
    await waitFor(() => {
      expect(api.verifySite).toHaveBeenCalledWith('site_render_1');
      expect(screen.getByText('Verification endpoint returned HTTP 404. Expected HTTP 200 with verify token.')).toBeInTheDocument();
      expect(screen.getByText('Verify Site Ownership')).toBeInTheDocument();
    });
  });

  it('handles pingSiteNow successfully without throwing rendering errors', async () => {
    const verifiedSite = {
      ...mockUnverifiedSite,
      verified: 1,
      last_status: 200,
    };
    api.getSites.mockResolvedValue({ sites: [verifiedSite] });
    api.pingSiteNow.mockResolvedValue({
      message: 'Ping executed',
      result: { status: 200, responseMs: 120, ok: 1 },
      site: {
        ...verifiedSite,
        last_status: 200,
        last_ping_at: '2026-11-20T20:00:00.000Z',
      },
    });

    renderDashboard();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /ping direct transfer now/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /ping direct transfer now/i }));

    await waitFor(() => {
      expect(api.pingSiteNow).toHaveBeenCalledWith('site_render_1');
      expect(screen.queryByText(/something went wrong/i)).not.toBeInTheDocument();
    });
  });
});
