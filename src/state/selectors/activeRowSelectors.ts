import { createSelector } from 'reselect';
import { RechartsRootState } from '../store';
import { ChartData } from '../chartDataSlice';
import { GraphicalItemId } from '../graphicalItemsSlice';
import { TooltipIndex } from '../tooltipSlice';
import { findActiveRowIndex } from '../../util/DataUtils';
import { selectTooltipAxisDataKey } from './axisSelectors';
import { selectChartDataState } from './dataSelectors';
import { selectAllUnfilteredGraphicalItems } from './graphicalItemSelectors';
import {
  selectActiveLabel,
  selectActiveTooltipGraphicalItemId,
  selectActiveTooltipIndex,
  selectTooltipEventType,
} from './tooltipSelectors';

/**
 * The data that a graphical item draws: its own, or else the data of the chart.
 */
const selectDataOfGraphicalItem = (state: RechartsRootState, id: GraphicalItemId): ChartData | undefined => {
  const ownData = selectAllUnfilteredGraphicalItems(state).find(item => item.id === id)?.data;
  return ownData != null && ownData.length > 0 ? ownData : selectChartDataState(state).chartData;
};

/**
 * An item tooltip belongs to one graphical item. A synchronised chart receives the id of an item in another chart,
 * which says nothing about the items of this one.
 */
const selectIsAnotherItemActive = (state: RechartsRootState, id: GraphicalItemId): boolean => {
  const activeId = selectActiveTooltipGraphicalItemId(state);
  return activeId !== id && selectAllUnfilteredGraphicalItems(state).some(item => item.id === activeId);
};

/**
 * Index of the active row in the data of one graphical item.
 *
 * {@link selectActiveTooltipIndex} means two different things: with an item tooltip it is an index in the data,
 * and with an axis tooltip it is an index in the ticks of the axis. Graphical items that draw one shape for each
 * data row should compare the row index with this selector instead.
 *
 * Returns `null` when nothing is active, and `'-1'` when the item has no row in the active category,
 * or when the tooltip belongs to another item.
 */
export const selectActiveRowIndex: (state: RechartsRootState, id: GraphicalItemId) => TooltipIndex | null =
  createSelector(
    [
      selectActiveTooltipIndex,
      selectTooltipEventType,
      selectActiveLabel,
      selectTooltipAxisDataKey,
      selectDataOfGraphicalItem,
      selectIsAnotherItemActive,
    ],
    (activeIndex, tooltipEventType, activeLabel, axisDataKey, data, isAnotherItemActive): TooltipIndex | null => {
      if (activeIndex != null && tooltipEventType !== 'axis' && isAnotherItemActive) {
        return '-1';
      }
      if (
        activeIndex == null ||
        tooltipEventType !== 'axis' ||
        activeLabel == null ||
        axisDataKey == null ||
        data == null
      ) {
        return activeIndex;
      }
      return String(findActiveRowIndex(data, Number(activeIndex), axisDataKey, activeLabel));
    },
  );
