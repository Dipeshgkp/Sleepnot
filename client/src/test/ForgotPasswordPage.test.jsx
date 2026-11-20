import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import ForgotPasswordPage from '../pages/ForgotPasswordPage';
import { api } from '../services/api';

vi.mock('../services/api', () => ({
  api: {
    forgotPassword: vi.fn(),
  },
}));

describe('ForgotPasswordPage Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders forgot password form with email input and submit button', () => {
    render(
      <MemoryRouter>
        <ForgotPasswordPage />
      </MemoryRouter>
    );

    expect(screen.getByPlaceholderText('student@university.edu')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /send reset link/i })).toBeInTheDocument();
    expect(screen.getByText(/back to sign in/i)).toBeInTheDocument();
  });

  it('submits email and displays enumeration-safe success state', async () => {
    api.forgotPassword.mockResolvedValueOnce({
      ok: true,
      message: 'If an account with that email exists, a password reset link has been sent.',
    });

    render(
      <MemoryRouter>
        <ForgotPasswordPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText('student@university.edu'), {
      target: { value: 'student@test.edu' },
    });
    fireEvent.click(screen.getByRole('button', { name: /send reset link/i }));

    await waitFor(() => {
      expect(api.forgotPassword).toHaveBeenCalledWith('student@test.edu');
      expect(screen.getByText('Reset link dispatched')).toBeInTheDocument();
      expect(screen.getByText(/If an account with that email exists/i)).toBeInTheDocument();
    });
  });

  it('displays error message when rate limited or network failure occurs', async () => {
    api.forgotPassword.mockRejectedValueOnce(
      new Error('Too many password reset requests from this IP address. Please try again after an hour.')
    );

    render(
      <MemoryRouter>
        <ForgotPasswordPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText('student@university.edu'), {
      target: { value: 'student@test.edu' },
    });
    fireEvent.click(screen.getByRole('button', { name: /send reset link/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/Too many password reset requests from this IP address/i)
      ).toBeInTheDocument();
    });
  });
});
