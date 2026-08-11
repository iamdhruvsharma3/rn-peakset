import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { GradientButton } from '../GradientButton';
import { PeakThemeProvider } from '@/theme/ThemeProvider';

describe('GradientButton', () => {
  it('exposes a generous, accessible primary action', async () => {
    const onPress = jest.fn();
    const { getByLabelText } = await render(
      <PeakThemeProvider scheme="dark">
        <GradientButton label="Add exercise" onPress={onPress} />
      </PeakThemeProvider>,
    );

    const button = getByLabelText('Add exercise');
    expect(button.props.accessibilityRole).toBe('button');
    expect(button.props.style).toEqual(expect.arrayContaining([expect.objectContaining({ minHeight: 56 })]));
    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not fire while disabled', async () => {
    const onPress = jest.fn();
    const { getByLabelText } = await render(
      <PeakThemeProvider scheme="dark">
        <GradientButton label="Save" onPress={onPress} disabled />
      </PeakThemeProvider>,
    );
    await fireEvent.press(getByLabelText('Save'));
    expect(onPress).not.toHaveBeenCalled();
  });
});
