import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import ReadingForm from './ReadingForm.jsx';
import { api } from './api.js';

// Replace only the network helper; keep SLOTS, today(), etc. real.
vi.mock('./api.js', async (importOriginal) => ({
  ...(await importOriginal()),
  api: vi.fn(),
}));

const DATE = '2026-10-15';

function setup(props = {}) {
  const onDone = vi.fn();
  const onCancel = vi.fn();
  const user = userEvent.setup();
  render(<ReadingForm date={DATE} onDone={onDone} onCancel={onCancel} {...props} />);
  return { user, onDone, onCancel };
}

describe('ReadingForm', () => {
  beforeEach(() => api.mockReset());

  it('offers all four time slots', () => {
    setup();
    const options = screen.getAllByRole('option').map((o) => o.textContent);
    expect(options).toEqual(['Morning (fasting)', 'After breakfast', 'After lunch', 'After dinner']);
  });

  it('submits the chosen slot and value for the selected date', async () => {
    api.mockResolvedValue({});
    const { user, onDone } = setup();

    await user.selectOptions(screen.getByRole('combobox'), 'after_lunch');
    await user.type(screen.getByLabelText('Glucose value'), '135');
    await user.click(screen.getByRole('button', { name: 'Add reading' }));

    expect(api).toHaveBeenCalledWith('/readings', {
      method: 'POST',
      body: { date: DATE, slot: 'after_lunch', value: 135 },
    });
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('clears the value field after a successful save', async () => {
    api.mockResolvedValue({});
    const { user } = setup();
    const input = screen.getByLabelText('Glucose value');

    await user.type(input, '110');
    await user.click(screen.getByRole('button', { name: 'Add reading' }));

    expect(input).toHaveValue(null); // empty number input
  });

  it('shows the API validation message when the value is missing', async () => {
    api.mockRejectedValueOnce(new Error('Please enter a glucose value.'));
    const { user, onDone } = setup();

    await user.click(screen.getByRole('button', { name: 'Add reading' }));

    expect(api).toHaveBeenCalledWith('/readings', {
      method: 'POST',
      body: { date: DATE, slot: 'morning', value: '' },
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('Please enter a glucose value.');
    expect(onDone).not.toHaveBeenCalled();
  });

  it('shows the duplicate-slot error and keeps what the user typed', async () => {
    api.mockRejectedValueOnce(new Error('You already have an After lunch reading for this date.'));
    const { user } = setup();

    await user.selectOptions(screen.getByRole('combobox'), 'after_lunch');
    await user.type(screen.getByLabelText('Glucose value'), '140');
    await user.click(screen.getByRole('button', { name: 'Add reading' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You already have an After lunch reading for this date.'
    );
    expect(screen.getByLabelText('Glucose value')).toHaveValue(140);
  });

  it('removes an old error once a later submit succeeds', async () => {
    api.mockRejectedValueOnce(new Error('Value must be between 40 and 600 mg/dl.')).mockResolvedValueOnce({});
    const { user } = setup();
    const input = screen.getByLabelText('Glucose value');

    await user.type(input, '30');
    await user.click(screen.getByRole('button', { name: 'Add reading' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();

    await user.clear(input);
    await user.type(input, '95');
    await user.click(screen.getByRole('button', { name: 'Add reading' }));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  describe('edit mode', () => {
    const editing = { id: 7, slot: 'after_dinner', value: 160 };

    it('prefills the form and sends a PUT for that reading', async () => {
      api.mockResolvedValue({});
      const { user, onDone } = setup({ editing });

      expect(screen.getByRole('combobox')).toHaveValue('after_dinner');
      expect(screen.getByLabelText('Glucose value')).toHaveValue(160);

      const input = screen.getByLabelText('Glucose value');
      await user.clear(input);
      await user.type(input, '150');
      await user.click(screen.getByRole('button', { name: 'Save' }));

      expect(api).toHaveBeenCalledWith('/readings/7', {
        method: 'PUT',
        body: { date: DATE, slot: 'after_dinner', value: 150 },
      });
      expect(onDone).toHaveBeenCalledTimes(1);
    });

    it('lets the user cancel without saving', async () => {
      const { user, onCancel } = setup({ editing });

      await user.click(screen.getByRole('button', { name: 'Cancel' }));

      expect(onCancel).toHaveBeenCalledTimes(1);
      expect(api).not.toHaveBeenCalled();
    });
  });
});