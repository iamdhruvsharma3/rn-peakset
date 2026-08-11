import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { PeakThemeProvider } from '@/theme/ThemeProvider';
import { NumberStepper } from '../NumberStepper';

describe('NumberStepper', () => {
  it('increments, decrements, and accepts direct input', async () => {
    const onChange = jest.fn();
    const { getByLabelText } = await render(
      <PeakThemeProvider scheme="dark">
        <NumberStepper label="Weight" value={80} step={2.5} minimum={0.1} onChange={onChange} suffix="kg" />
      </PeakThemeProvider>,
    );
    await fireEvent.press(getByLabelText('Increase Weight'));
    await fireEvent.press(getByLabelText('Decrease Weight'));
    await fireEvent.changeText(getByLabelText('Weight value'), '82.5');
    expect(onChange).toHaveBeenNthCalledWith(1, 82.5);
    expect(onChange).toHaveBeenNthCalledWith(2, 77.5);
    expect(onChange).toHaveBeenNthCalledWith(3, 82.5);
  });

  it('does not decrement below the minimum', async () => {
    const onChange = jest.fn();
    const { getByLabelText } = await render(
      <PeakThemeProvider scheme="dark">
        <NumberStepper label="Reps" value={1} step={1} minimum={1} onChange={onChange} />
      </PeakThemeProvider>,
    );
    await fireEvent.press(getByLabelText('Decrease Reps'));
    expect(onChange).toHaveBeenCalledWith(1);
  });
});
