import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { Pagination } from './Pagination';

const baseProps = {
  page: 1,
  totalPages: 4,
  total: 42,
  limit: 12,
  onPageChange: vi.fn(),
};

describe('Pagination', () => {
  it('renders correct label', () => {
    const { container } = render(<Pagination {...baseProps} page={2} />);
    // Text is split across multiple nodes — check the span's full text content
    const span = container.querySelector('span');
    expect(span?.textContent?.replace(/\s+/g, ' ').trim()).toBe('13 – 24 of 42');
  });

  it('disables prev button on first page', () => {
    render(<Pagination {...baseProps} page={1} />);
    expect(screen.getByLabelText('Previous page')).toBeDisabled();
  });

  it('disables next button on last page', () => {
    render(<Pagination {...baseProps} page={4} />);
    expect(screen.getByLabelText('Next page')).toBeDisabled();
  });

  it('calls onPageChange with next page on next click', async () => {
    const onPageChange = vi.fn();
    render(<Pagination {...baseProps} page={2} onPageChange={onPageChange} />);
    await userEvent.click(screen.getByLabelText('Next page'));
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it('calls onPageChange with prev page on prev click', async () => {
    const onPageChange = vi.fn();
    render(<Pagination {...baseProps} page={3} onPageChange={onPageChange} />);
    await userEvent.click(screen.getByLabelText('Previous page'));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('returns null when totalPages is 1', () => {
    const { container } = render(<Pagination {...baseProps} totalPages={1} />);
    expect(container.firstChild).toBeNull();
  });
});
