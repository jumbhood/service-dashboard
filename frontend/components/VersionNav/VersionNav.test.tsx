import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { VersionNav } from './VersionNav';
import { Version } from '../../types';

const versions: Version[] = [
  {
    id: 'v3',
    serviceId: 's1',
    versionNumber: '3.0.0',
    description: 'Latest',
    apiSchema: null,
    releasedAt: '2025-01-10T00:00:00Z',
    createdAt: '2025-01-10T00:00:00Z',
    updatedAt: '2025-01-10T00:00:00Z',
  },
  {
    id: 'v1',
    serviceId: 's1',
    versionNumber: '1.0.0',
    description: 'Initial',
    apiSchema: null,
    releasedAt: '2024-01-15T00:00:00Z',
    createdAt: '2024-01-15T00:00:00Z',
    updatedAt: '2024-01-15T00:00:00Z',
  },
];

describe('VersionNav', () => {
  it('renders all versions', () => {
    render(<VersionNav versions={versions} selectedId="v3" onSelect={() => {}} />);
    expect(screen.getByText('3.0.0')).toBeDefined();
    expect(screen.getByText('1.0.0')).toBeDefined();
  });

  it('highlights the selected version', () => {
    render(<VersionNav versions={versions} selectedId="v3" onSelect={() => {}} />);
    // Selected version text gets the blue colour class; background is hover-only
    const versionText = screen.getByText('3.0.0');
    expect(versionText.className).toContain('text-[#1755C8]');
  });

  it('calls onSelect with version id on click', async () => {
    const onSelect = vi.fn();
    render(<VersionNav versions={versions} selectedId="v3" onSelect={onSelect} />);
    await userEvent.click(screen.getByText('1.0.0'));
    expect(onSelect).toHaveBeenCalledWith('v1');
  });
});
