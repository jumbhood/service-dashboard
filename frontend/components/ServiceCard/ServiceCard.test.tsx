import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { ServiceCard } from './ServiceCard';
import { Service } from '../../types';

const mockService: Service = {
  id: 'abc-123',
  name: 'Locate Us',
  published: true,
  organizationId: 'org-1',
  latestDescription: 'Lorem ipsum dolor sit amet',
  versionCount: 3,
  createdAt: '2024-01-01T00:00:00Z',
};

describe('ServiceCard', () => {
  it('renders service name', () => {
    render(<ServiceCard service={mockService} orgSlug="acme-corp" />);
    expect(screen.getByText('Locate Us')).toBeDefined();
  });

  it('renders latest description', () => {
    render(<ServiceCard service={mockService} orgSlug="acme-corp" />);
    expect(screen.getByText('Lorem ipsum dolor sit amet')).toBeDefined();
  });

  it('renders version count badge', () => {
    render(<ServiceCard service={mockService} orgSlug="acme-corp" />);
    expect(screen.getByText('3')).toBeDefined();
    expect(screen.getByText('Versions')).toBeDefined();
  });

  it('links to service detail page', () => {
    render(<ServiceCard service={mockService} orgSlug="acme-corp" />);
    const link = screen.getByRole('link');
    expect(link.getAttribute('href')).toBe('/acme-corp/services/abc-123');
  });

  it('shows Published badge for admin', () => {
    render(<ServiceCard service={mockService} orgSlug="acme-corp" isAdmin />);
    expect(screen.getByText('Published')).toBeDefined();
  });

  it('shows Unpublished badge for unpublished service', () => {
    const unpublished = { ...mockService, published: false };
    render(<ServiceCard service={unpublished} orgSlug="acme-corp" isAdmin />);
    expect(screen.getByText('Unpublished')).toBeDefined();
  });

  it('does not show status badge for unauthenticated users', () => {
    render(<ServiceCard service={mockService} orgSlug="acme-corp" />);
    expect(screen.queryByText('Published')).toBeNull();
    expect(screen.queryByText('Unpublished')).toBeNull();
  });

  it('card is fully clickable as a link', () => {
    render(<ServiceCard service={mockService} orgSlug="acme-corp" />);
    expect(screen.getByRole('link')).toBeDefined();
  });
});
