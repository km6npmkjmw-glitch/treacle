import React, { useEffect, useRef, useLayoutEffect } from 'react';
import {
  createChart,
  ColorType,
  type IChartApi,
  type ISeriesApi,
  type CandlestickData,
  type LineData,
} from 'lightweight-charts';
import type { Stock } from '../core/gameTypes';
import styles from './ChartPanel.module.css';

interface ChartPanelProps {
  stock: Stock | null;
}

export const ChartPanel: React.FC<ChartPanelProps> = ({ stock }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candlestickSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const sma5SeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const sma20SeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const resizeHandlerRef = useRef<(() => void) | null>(null);

  // チャートの初期化（一度だけ実行）
  useLayoutEffect(() => {
    // SSR防御
    if (typeof window === 'undefined') return;
    if (!containerRef.current) return;
    if (chartRef.current) return; // React.StrictMode の二重実行対策

    const container = containerRef.current;
    
    // DOMが完全にマウントされるまで待つ
    if (!container.parentElement) {
      return;
    }

    const width = container.clientWidth || 800;
    const height = 300;

    if (width <= 0 || height <= 0) {
      return;
    }

    // チャートを作成（requestAnimationFrameで次のフレームで実行）
    const rafId = requestAnimationFrame(() => {
      if (!containerRef.current || chartRef.current) return;
      
      const chart = createChart(container, {
        width,
        height,
        layout: {
          background: { type: ColorType.Solid, color: '#0f172a' },
          textColor: '#94a3b8',
        },
        grid: {
          vertLines: { color: '#1e293b' },
          horzLines: { color: '#1e293b' },
        },
        rightPriceScale: {
          borderVisible: false,
        },
        timeScale: {
          timeVisible: true,
          secondsVisible: false,
          borderVisible: false,
        },
      }) as IChartApi;

      chartRef.current = chart;

      // ローソク足シリーズを追加
      const candlestickSeries = chart.addCandlestickSeries({
        upColor: '#10b981',
        downColor: '#ef4444',
        borderVisible: false,
        wickUpColor: '#10b981',
        wickDownColor: '#ef4444',
      });
      candlestickSeriesRef.current = candlestickSeries;

      // SMA5シリーズを追加
      const sma5Series = chart.addLineSeries({
        color: '#3b82f6',
        lineWidth: 2,
        title: 'SMA5',
      });
      sma5SeriesRef.current = sma5Series;

      // SMA20シリーズを追加
      const sma20Series = chart.addLineSeries({
        color: '#f59e0b',
        lineWidth: 2,
        title: 'SMA20',
      });
      sma20SeriesRef.current = sma20Series;

      // リサイズ対応
      const handleResize = () => {
        if (!containerRef.current || !chartRef.current) return;
        const newWidth = containerRef.current.clientWidth;
        if (newWidth > 0) {
          chartRef.current.applyOptions({ width: newWidth, height });
        }
      };

      resizeHandlerRef.current = handleResize;
      window.addEventListener('resize', handleResize);
    });

    // クリーンアップ
    return () => {
      cancelAnimationFrame(rafId);
      if (resizeHandlerRef.current) {
        window.removeEventListener('resize', resizeHandlerRef.current);
        resizeHandlerRef.current = null;
      }
      if (chartRef.current) {
        try {
          chartRef.current.remove();
        } catch (e) {
          // ignore
        }
      }
      chartRef.current = null;
      candlestickSeriesRef.current = null;
      sma5SeriesRef.current = null;
      sma20SeriesRef.current = null;
    };
  }, []); // 一度だけ実行

  // データ更新（stockが変更されたとき）
  useEffect(() => {
    if (!stock) return;

    // ローソク足データを更新
    if (stock.candles && stock.candles.length > 0 && candlestickSeriesRef.current) {
      const candlestickData: CandlestickData[] = stock.candles
        .filter(
          (c) =>
            c &&
            c.time &&
            Number.isFinite(c.open) &&
            c.open > 0 &&
            Number.isFinite(c.close) &&
            c.close > 0 &&
            Number.isFinite(c.high) &&
            c.high > 0 &&
            Number.isFinite(c.low) &&
            c.low > 0 &&
            c.high >= c.low
        )
        .map((c) => ({
          time: c.time as any, // lightweight-chartsのTime型に変換
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
        }));

      if (candlestickData.length > 0) {
        candlestickSeriesRef.current.setData(candlestickData);
      }
    }

    // SMA5データを更新
    if (
      stock.sma5 &&
      stock.sma5.length > 0 &&
      stock.candles &&
      stock.candles.length > 0 &&
      sma5SeriesRef.current
    ) {
      const sma5Data: LineData[] = stock.candles
        .map((c, idx) => {
          const smaValue = stock.sma5[idx];
          if (
            c &&
            c.time &&
            smaValue !== undefined &&
            Number.isFinite(smaValue) &&
            smaValue > 0
          ) {
            return {
              time: c.time as any,
              value: smaValue,
            };
          }
          return null;
        })
        .filter((d): d is LineData => d !== null);

      if (sma5Data.length > 0) {
        sma5SeriesRef.current.setData(sma5Data);
      }
    }

    // SMA20データを更新
    if (
      stock.sma20 &&
      stock.sma20.length > 0 &&
      stock.candles &&
      stock.candles.length > 0 &&
      sma20SeriesRef.current
    ) {
      const sma20Data: LineData[] = stock.candles
        .map((c, idx) => {
          const smaValue = stock.sma20[idx];
          if (
            c &&
            c.time &&
            smaValue !== undefined &&
            Number.isFinite(smaValue) &&
            smaValue > 0
          ) {
            return {
              time: c.time as any,
              value: smaValue,
            };
          }
          return null;
        })
        .filter((d): d is LineData => d !== null);

      if (sma20Data.length > 0) {
        sma20SeriesRef.current.setData(sma20Data);
      }
    }

    // チャートをフィット
    if (chartRef.current) {
      setTimeout(() => {
        if (chartRef.current) {
          try {
            chartRef.current.timeScale().fitContent();
          } catch (e) {
            // ignore
          }
        }
      }, 100);
    }
  }, [stock?.ticker, stock?.candles?.length, stock?.sma5?.length, stock?.sma20?.length]);

  if (!stock) {
    return (
      <div className={styles.panel}>
        <div className={styles.placeholder}>銘柄を選択してください</div>
      </div>
    );
  }

  const priceChange =
    stock.candles.length > 1
      ? stock.currentPrice - stock.candles[stock.candles.length - 2].close
      : 0;
  const priceChangePercent =
    stock.candles.length > 1
      ? (priceChange / stock.candles[stock.candles.length - 2].close) * 100
      : 0;

  // 簡易ボラティリティ計算（直近20本の標準偏差）
  const recentCloses = stock.candles.slice(-20).map((c) => c.close);
  const avg = recentCloses.reduce((a, b) => a + b, 0) / recentCloses.length;
  const variance =
    recentCloses.reduce((sum, price) => sum + Math.pow(price - avg, 2), 0) /
    recentCloses.length;
  const volatility = Math.sqrt(variance);

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <div className={styles.stockInfo}>
          <h3 className={styles.stockName}>{stock.name}</h3>
          <span className={styles.ticker}>{stock.ticker}</span>
        </div>
        <div className={styles.stats}>
          <div className={styles.stat}>
            <span className={styles.statLabel}>現在値</span>
            <span className={styles.statValue}>
              ¥{Math.round(stock.currentPrice).toLocaleString()}
            </span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>変化</span>
            <span
              className={`${styles.statValue} ${
                priceChange >= 0 ? styles.positive : styles.negative
              }`}
            >
              {priceChange >= 0 ? '+' : ''}
              {Math.round(priceChange).toLocaleString()} (
              {priceChangePercent >= 0 ? '+' : ''}
              {priceChangePercent.toFixed(2)}%)
            </span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>ボラ</span>
            <span className={styles.statValue}>{volatility.toFixed(0)}</span>
          </div>
        </div>
      </div>
      <div
        ref={containerRef}
        className={styles.chart}
        style={{ minHeight: '300px', width: '100%' }}
      />
    </div>
  );
};
