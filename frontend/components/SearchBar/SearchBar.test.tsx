import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { SearchBar } from './SearchBar';

describe('SearchBar', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders with placeholder', () => {
    vi.useRealTimers();
    render(<SearchBar onChange={() => {}} placeholder="Search services" />);
    expect(screen.getByPlaceholderText('Search services')).toBeDefined();
  });

  it('calls onChange after debounce delay', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
    render(<SearchBar onChange={onChange} debounceMs={300} />);

    const input = screen.getByRole('textbox');
    await user.type(input, 'hello');

    expect(onChange).not.toHaveBeenCalledWith('hello');

    await act(async () => {
      vi.advanceTimersByTime(300);
    });

    expect(onChange).toHaveBeenCalledWith('hello');
  });

  it('does not fire with the final value before debounce completes', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
    render(<SearchBar onChange={onChange} debounceMs={300} />);

    const input = screen.getByRole('textbox');
    await user.type(input, 'ab');

    await act(async () => {
      vi.advanceTimersByTime(100);
    });

    // Not yet fired after 100ms
    const calls = onChange.mock.calls.filter((c) => c[0] === 'ab');
    expect(calls.length).toBe(0);
  });
});
