import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import ResetPasswordPage from '../pages/ResetPasswordPage';
import { api } from '../services/api';

vi.mock('../services/api', () => ({
  api: {
    resetPassword: vi.fn(),
  },
}));

describe('ResetPasswordPage Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('displays invalid link notice when no token parameter is in URL', () => {
    render(
      <MemoryRouter initialEntries={['/reset-password']}>
        <ResetPasswordPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Invalid Reset Link')).toBeInTheDocument();
    expect(screen.getByText(/No password reset token was provided/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /request new reset link/i })).toBeInTheDocument();
  });

  it('renders password reset form when valid token is in URL', () => {
    render(
      <MemoryRouter initialEntries={['/reset-password?token=sample_test_token_123']}>
        <ResetPasswordPage />
      </MemoryRouter>
    );

    expect(screen.getByPlaceholderText('At least 8 characters')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Re-enter password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /update password/i })).toBeInTheDocument();
  });

  it('validates password length and mismatch before calling API', async () => {
    render(
      <MemoryRouter initialEntries={['/reset-password?token=sample_test_token_123']}>
        <ResetPasswordPage />
      </MemoryRouter>
    );

    // Short password
    fireEvent.change(screen.getByPlaceholderText('At least 8 characters'), {
      target: { value: 'short' },
    });
    fireEvent.change(screen.getByPlaceholderText('Re-enter password'), {
      target: { value: 'short' },
    });
    fireEvent.click(screen.getByRole('button', { name: /update password/i }));

    expect(screen.getByText('Password must be at least 8 characters long.')).toBeInTheDocument();
    expect(api.resetPassword).not.toHaveBeenCalled();

    // Mismatched passwords
    fireEvent.change(screen.getByPlaceholderText('At least 8 characters'), {
      target: { value: 'Password123!' },
    });
    fireEvent.change(screen.getByPlaceholderText('Re-enter password'), {
      target: { value: 'DifferentPassword123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /update password/i }));

    expect(screen.getByText('Passwords do not match.')).toBeInTheDocument();
    expect(api.resetPassword).not.toHaveBeenCalled();
  });

  it('submits valid password and displays success state', async () => {
    api.resetPassword.mockResolvedValueOnce({
      ok: true,
      message: 'Password has been reset successfully.',
    });

    render(
      <MemoryRouter initialEntries={['/reset-password?token=valid_token_xyz']}>
        <ResetPasswordPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText('At least 8 characters'), {
      target: { value: 'BrandNewSecurePassword123!' },
    });
    fireEvent.change(screen.getByPlaceholderText('Re-enter password'), {
      target: { value: 'BrandNewSecurePassword123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /update password/i }));

    await waitFor(() => {
      expect(api.resetPassword).toHaveBeenCalledWith('valid_token_xyz', 'BrandNewSecurePassword123!');
      expect(screen.getByText('Password reset successful!')).toBeInTheDocument();
    });
  });

  it('displays error message when token is expired or invalid on server', async () => {
    api.resetPassword.mockRejectedValueOnce(new Error('Invalid or expired password reset link'));

    render(
      <MemoryRouter initialEntries={['/reset-password?token=expired_token_xyz']}>
        <ResetPasswordPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText('At least 8 characters'), {
      target: { value: 'BrandNewSecurePassword123!' },
    });
    fireEvent.change(screen.getByPlaceholderText('Re-enter password'), {
      target: { value: 'BrandNewSecurePassword123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /update password/i }));

    await waitFor(() => {
      expect(screen.getByText('Invalid or expired password reset link')).toBeInTheDocument();
    });
  });
});
