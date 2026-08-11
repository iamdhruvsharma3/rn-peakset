import React from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { LineChart } from 'react-native-gifted-charts';

import { AppText } from '@/components/ui/AppText';
import type { ChartDatum, ProgressMetric } from './chartData';
import { usePeakTheme } from '@/theme/ThemeProvider';

export function ProgressChart({ data, metric, unit }: { data: ChartDatum[]; metric: ProgressMetric; unit: string }) {
  const { colors } = usePeakTheme();
  const { width } = useWindowDimensions();
  const chartWidth = Math.max(260, width - 84);
  const suffix = metric === 'reps' ? ' reps' : ` ${unit}`;

  if (data.length < 2) {
    return (
      <View style={[styles.sparse, { borderColor: colors.border }]}>
        <AppText variant="heading">One more point unlocks the trend</AppText>
        <AppText color={colors.textMuted} style={styles.sparseCopy}>Log this exercise again and the progress line will appear here.</AppText>
      </View>
    );
  }

  return (
    <View
      accessible
      accessibilityLabel={`${metric} progress from ${data[0]?.value}${suffix} to ${data.at(-1)?.value}${suffix} across ${data.length} workouts`}
      style={styles.chartWrap}
    >
      <LineChart
        data={data.map((item, index) => ({
          value: item.value,
          label: index === 0 || index === data.length - 1 || data.length <= 6 ? item.label : '',
          dataPointText: index === data.length - 1 ? `${item.value}` : undefined,
        }))}
        width={chartWidth}
        height={220}
        areaChart
        curved={data.length > 2}
        color={colors.primary}
        thickness={3}
        startFillColor={colors.primary}
        endFillColor={colors.background}
        startOpacity={0.25}
        endOpacity={0.01}
        dataPointsColor={colors.secondary}
        dataPointsRadius={4}
        focusEnabled
        showStripOnFocus
        stripColor={colors.borderStrong}
        showTextOnFocus
        textColor={colors.text}
        textFontSize={11}
        yAxisColor="transparent"
        xAxisColor={colors.border}
        yAxisTextStyle={{ color: colors.textFaint, fontSize: 10 }}
        xAxisLabelTextStyle={{ color: colors.textFaint, fontSize: 10 }}
        hideRules={false}
        rulesColor={colors.border}
        rulesType="dashed"
        noOfSections={4}
        initialSpacing={10}
        endSpacing={10}
        spacing={Math.max(46, chartWidth / Math.max(data.length - 1, 1))}
        isAnimated
        animationDuration={650}
        adjustToWidth
      />
    </View>
  );
}

const styles = StyleSheet.create({
  chartWrap: { minHeight: 250, overflow: 'hidden', marginTop: 8 },
  sparse: { minHeight: 210, borderWidth: 1, borderStyle: 'dashed', borderRadius: 18, alignItems: 'center', justifyContent: 'center', padding: 24 },
  sparseCopy: { textAlign: 'center', marginTop: 7, maxWidth: 260 },
});
