import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  DISPLACEMENT_TIERS,
  FUEL_PRICE_PRESETS,
  VEHICLE_PRESETS,
  calculateRefuelMode,
  calculateTripMode,
  formatFuelNumber,
  type DisplacementTierId,
  type FuelCalcMode,
  type FuelErrorCode,
  type FuelRatingLevel,
  type VehiclePreset,
} from '../../lib/fuelCalculator'
import {
  AlertCircle,
  Car,
  CheckCircle2,
  Coins,
  Droplets,
  Fuel,
  Gauge,
  Info,
  MapPin,
  Route,
  Sparkles,
  Trash2,
} from 'lucide-react'

const DEFAULT_FUEL_LITERS = '40'
const DEFAULT_DISTANCE_KM = '500'
const DEFAULT_CONSUMPTION = '8.0'
const DEFAULT_FUEL_PRICE = '7.50'

export default function FuelCalculator() {
  const { language } = useI18n()

  const [mode, setMode] = useState<FuelCalcMode>('refuel')
  const [fuelLitersInput, setFuelLitersInput] = useState<string>(DEFAULT_FUEL_LITERS)
  const [distanceInput, setDistanceInput] = useState<string>(DEFAULT_DISTANCE_KM)
  const [consumptionInput, setConsumptionInput] = useState<string>(DEFAULT_CONSUMPTION)
  const [fuelPriceInput, setFuelPriceInput] = useState<string>(DEFAULT_FUEL_PRICE)
  const [tierId, setTierId] = useState<DisplacementTierId>('medium')

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        modeRefuel: 'Refuel Log Mode',
        modeRefuelDesc: 'Enter fuel added & distance driven to calculate L/100km',
        modeTrip: 'Trip Budget Mode',
        modeTripDesc: 'Enter trip distance, consumption & fuel price to estimate cost',
        clear: 'Clear',
        copyResult: 'Copy Result',
        fuelAddedLabel: 'Fuel Added',
        fuelUnit: 'L',
        distanceLabel: 'Distance Driven',
        tripDistanceLabel: 'Trip Distance',
        distanceUnit: 'km',
        consumptionLabel: 'Fuel Consumption',
        consumptionUnit: 'L/100km',
        fuelPriceLabel: 'Fuel Price (editable)',
        priceUnit: '/ L',
        currencyPrefix: '¥',
        currencyPerKm: '¥/km',
        currencyPer100Km: '¥/100km',
        fuelPresetsLabel: 'Reference Fuel Prices',
        fuelPresetsHint: 'Static reference values — edit freely for your local price',
        vehiclePresetsLabel: 'Common Vehicle Presets',
        displacementLabel: 'Displacement Reference Tier',
        heroRefuelTitle: 'Fuel Consumption (L/100km)',
        heroTripTitle: 'Estimated Trip Fuel Cost',
        statConsumption: 'Fuel Consumption',
        statCostPerKm: 'Cost per km',
        statLitersPerKm: 'Fuel per km',
        statTotalCost: 'Total Fuel Cost',
        statTotalFuel: 'Total Fuel',
        statCostPer100Km: 'Cost per 100 km',
        statKmPerLiter: 'Distance per Liter',
        ratingCardTitle: 'Fuel Efficiency Rating',
        ratingReferenceNote: 'For reference only — actual consumption varies by traffic, driving style, A/C, and load.',
        ratingLabels: {
          eco: 'Eco / Efficient',
          normal: 'Normal',
          high: 'High',
        } as Record<FuelRatingLevel, string>,
        ratingDescriptions: {
          eco: 'Below the typical range for this displacement tier — great fuel economy.',
          normal: 'Within the typical reference range for this displacement tier.',
          high: 'Above the typical range for this displacement tier — consider checking tire pressure or driving habits.',
        } as Record<FuelRatingLevel, string>,
        rulesTitle: 'Formulas & Notes',
        rulesItems: [
          'Refuel Mode: Consumption (L/100km) = (Fuel Added ÷ Distance) × 100; Cost per km = (Fuel Added × Fuel Price) ÷ Distance.',
          'Trip Budget Mode: Estimated Fuel (L) = (Trip Distance ÷ 100) × Consumption; Total Cost = Estimated Fuel × Fuel Price.',
          'Default 92#/95#/98# gasoline and 0# diesel prices are static local reference defaults (no online lookup) and can be freely modified.',
          'Efficiency ratings are grouped by engine displacement tiers and are for reference only.',
        ],
        errors: {
          empty_distance: 'Please enter the distance (km).',
          invalid_distance: 'Distance must be a valid number.',
          zero_or_negative_distance: 'Distance must be greater than 0 km.',
          empty_fuel: 'Please enter the fuel amount added (L).',
          invalid_fuel: 'Fuel amount must be a valid number.',
          zero_or_negative_fuel: 'Fuel amount must be greater than 0 L.',
          empty_consumption: 'Please enter the fuel consumption (L/100km).',
          invalid_consumption: 'Fuel consumption must be a valid number.',
          zero_or_negative_consumption: 'Fuel consumption must be greater than 0 L/100km.',
          empty_price: 'Please enter the fuel price.',
          invalid_price: 'Fuel price must be a valid number.',
          negative_price: 'Fuel price cannot be negative.',
          overflow: 'Input value is too large. Please enter a realistic number.',
        } as Record<FuelErrorCode, string>,
        summaryHeader: 'Fuel Calculator Result',
        summaryMode: 'Mode',
        summaryDistance: 'Distance',
        summaryFuel: 'Fuel Amount',
        summaryPrice: 'Fuel Price',
        summaryConsumption: 'Consumption',
        summaryLitersPerKm: 'Fuel per km',
        summaryCostPerKm: 'Cost per km',
        summaryTotalCost: 'Total Fuel Cost',
        summaryRating: 'Efficiency Rating',
        summaryDisclaimer: 'Note: For reference only.',
      }
    }

    if (language === 'ja-JP') {
      return {
        modeRefuel: '給油記録モード',
        modeRefuelDesc: '給油量と走行距離から 100km あたりの燃費（L/100km）を算出',
        modeTrip: '走行予算モード',
        modeTripDesc: '走行距離・燃費・燃料単価から予想給油量と燃料代を算出',
        clear: 'クリア',
        copyResult: '結果をコピー',
        fuelAddedLabel: '給油量',
        fuelUnit: 'L',
        distanceLabel: '走行距離',
        tripDistanceLabel: '予定走行距離',
        distanceUnit: 'km',
        consumptionLabel: '燃費（100kmあたり）',
        consumptionUnit: 'L/100km',
        fuelPriceLabel: '燃料単価（手動変更可）',
        priceUnit: '/ L',
        currencyPrefix: '¥',
        currencyPerKm: '¥/km',
        currencyPer100Km: '¥/100km',
        fuelPresetsLabel: '燃料単価プリセット（参考値）',
        fuelPresetsHint: '通信せずローカル参考値を入力します。自由に変更できます',
        vehiclePresetsLabel: '代表的な車種の燃費プリセット',
        displacementLabel: '排気量クラス（評価基準）',
        heroRefuelTitle: '100km あたり燃費',
        heroTripTitle: '予想燃料代合計',
        statConsumption: '100km 燃費',
        statCostPerKm: '1km あたり燃料代',
        statLitersPerKm: '1km あたり消費量',
        statTotalCost: '合計燃料代',
        statTotalFuel: '合計燃料量',
        statCostPer100Km: '100km あたり燃料代',
        statKmPerLiter: '1L あたり走行距離',
        ratingCardTitle: '燃費レベル評価',
        ratingReferenceNote: '※あくまで参考目安です。実際の燃費は道路状況・運転スタイル・エアコン・積載量により変動します。',
        ratingLabels: {
          eco: '低燃費',
          normal: '標準',
          high: '高め',
        } as Record<FuelRatingLevel, string>,
        ratingDescriptions: {
          eco: '選択した排気量クラスの基準より低く、非常に経済的な燃費です。',
          normal: '選択した排気量クラスの一般的な参考範囲内です。',
          high: '選択した排気量クラスの参考範囲より高めです。渋滞や空気圧などもご確認ください。',
        } as Record<FuelRatingLevel, string>,
        rulesTitle: '計算式とご案内',
        rulesItems: [
          '給油記録モード：燃費 (L/100km) = (給油量 ÷ 走行距離) × 100、1km 単価 = (給油量 × 燃料単価) ÷ 走行距離。',
          '走行予算モード：予想燃料量 (L) = (予定距離 ÷ 100) × 燃費、合計燃料代 = 予想燃料量 × 燃料単価。',
          'ガソリン（92/95/98号）および軽油の単価はオフラインの初期参考値です。地域の価格に合わせて手動で編集してください。',
          '燃費評価は排気量クラス別の参考レンジに基づいており、目安としてご活用ください。',
        ],
        errors: {
          empty_distance: '走行距離（km）を入力してください。',
          invalid_distance: '走行距離は有効な数値で入力してください。',
          zero_or_negative_distance: '走行距離は 0 より大きい値を入力してください。',
          empty_fuel: '給油量（L）を入力してください。',
          invalid_fuel: '給油量は有効な数値で入力してください。',
          zero_or_negative_fuel: '給油量は 0 より大きい値を入力してください。',
          empty_consumption: '燃費（L/100km）を入力してください。',
          invalid_consumption: '燃費は有効な数値で入力してください。',
          zero_or_negative_consumption: '燃費は 0 より大きい値を入力してください。',
          empty_price: '燃料単価を入力してください。',
          invalid_price: '燃料単価は有効な数値で入力してください。',
          negative_price: '燃料単価に負の数は指定できません。',
          overflow: '入力値が大きすぎます。現実的な範囲の数値をご入力ください。',
        } as Record<FuelErrorCode, string>,
        summaryHeader: '燃費・燃料代 計算結果',
        summaryMode: 'モード',
        summaryDistance: '走行距離',
        summaryFuel: '燃料量',
        summaryPrice: '燃料単価',
        summaryConsumption: '100km 燃費',
        summaryLitersPerKm: '1km 消費量',
        summaryCostPerKm: '1km 燃料代',
        summaryTotalCost: '合計燃料代',
        summaryRating: '燃費評価',
        summaryDisclaimer: '※あくまで参考目安です。',
      }
    }

    return {
      modeRefuel: '加油记录模式',
      modeRefuelDesc: '输入加油量与行驶里程，实时计算百公里油耗与每公里油费',
      modeTrip: '行程预算模式',
      modeTripDesc: '输入行程距离、百公里油耗与油价，预算所需油量与总油费',
      clear: '清空',
      copyResult: '复制结果',
      fuelAddedLabel: '本次加油量',
      fuelUnit: 'L',
      distanceLabel: '行驶里程',
      tripDistanceLabel: '行程距离',
      distanceUnit: 'km',
      consumptionLabel: '百公里油耗',
      consumptionUnit: 'L/100km',
      fuelPriceLabel: '油价（可手动修改）',
      priceUnit: '元/L',
      currencyPrefix: '¥',
      currencyPerKm: '元/km',
      currencyPer100Km: '元/100km',
      fuelPresetsLabel: '常用油价参考预设',
      fuelPresetsHint: '本地默认参考价，不联网拉取，可随时按当地油价手动修改',
      vehiclePresetsLabel: '常用车型油耗预设',
      displacementLabel: '排量参考档位',
      heroRefuelTitle: '百公里油耗',
      heroTripTitle: '预计行程总油费',
      statConsumption: '百公里油耗',
      statCostPerKm: '每公里油费',
      statLitersPerKm: '每公里油耗',
      statTotalCost: '行程总油费',
      statTotalFuel: '总用油量',
      statCostPer100Km: '百公里油费',
      statKmPerLiter: '每升可行驶',
      ratingCardTitle: '油耗水平评价',
      ratingReferenceNote: '仅供参考：实际油耗受路况拥堵、驾驶习惯、空调开启与车辆载重等因素影响。',
      ratingLabels: {
        eco: '省油',
        normal: '正常',
        high: '偏高',
      } as Record<FuelRatingLevel, string>,
      ratingDescriptions: {
        eco: '低于当前排量档位的常规区间，燃油经济性表现优秀。',
        normal: '处于当前排量档位的正常参考区间内，表现均衡。',
        high: '高于当前排量档位的常规区间，可能受拥堵路况、胎压或驾驶习惯影响。',
      } as Record<FuelRatingLevel, string>,
      rulesTitle: '计算公式与说明',
      rulesItems: [
        '加油记录模式：百公里油耗 (L/100km) = (加油量 ÷ 行驶里程) × 100；每公里油费 = (加油量 × 油价) ÷ 行驶里程。',
        '行程预算模式：预计油量 (L) = (行程距离 ÷ 100) × 百公里油耗；行程总油费 = 预计油量 × 油价。',
        '92/95/98 号汽油与 0 号柴油预设为静态默认参考价（不联网获取实时油价），点击填入后可自由修改。',
        '油耗水平评价按排量档位给出省油 / 正常 / 偏高参考区间，结果仅供参考。',
      ],
      errors: {
        empty_distance: '请输入行驶里程（km）。',
        invalid_distance: '行驶里程格式无效，请输入合法数字。',
        zero_or_negative_distance: '行驶里程必须大于 0 km，不能为零或负数。',
        empty_fuel: '请输入加油量（L）。',
        invalid_fuel: '加油量格式无效，请输入合法数字。',
        zero_or_negative_fuel: '加油量必须大于 0 L，不能为零或负数。',
        empty_consumption: '请输入百公里油耗（L/100km）。',
        invalid_consumption: '百公里油耗格式无效，请输入合法数字。',
        zero_or_negative_consumption: '百公里油耗必须大于 0 L/100km，不能为零或负数。',
        empty_price: '请输入油价。',
        invalid_price: '油价格式无效，请输入合法数字。',
        negative_price: '油价不能为负数。',
        overflow: '输入数值过大，请输入合理范围内的数字。',
      } as Record<FuelErrorCode, string>,
      summaryHeader: '油耗计算结果',
      summaryMode: '计算模式',
      summaryDistance: '行程里程',
      summaryFuel: '用油量',
      summaryPrice: '油价',
      summaryConsumption: '百公里油耗',
      summaryLitersPerKm: '每公里油耗',
      summaryCostPerKm: '每公里油费',
      summaryTotalCost: '行程总油费',
      summaryRating: '油耗评价',
      summaryDisclaimer: '提示：油耗评价与参考油价仅供参考。',
    }
  }, [language])

  const result = useMemo(() => {
    if (mode === 'refuel') {
      return calculateRefuelMode(fuelLitersInput, distanceInput, fuelPriceInput, tierId)
    }
    return calculateTripMode(distanceInput, consumptionInput, fuelPriceInput, tierId)
  }, [mode, fuelLitersInput, distanceInput, consumptionInput, fuelPriceInput, tierId])

  const copyText = useMemo(() => {
    if (!result.ok) return ''
    const lines = [
      ui.summaryHeader,
      `${ui.summaryMode}: ${result.mode === 'refuel' ? ui.modeRefuel : ui.modeTrip}`,
      `${ui.summaryDistance}: ${formatFuelNumber(result.distanceKm, 2)} ${ui.distanceUnit}`,
      `${ui.summaryFuel}: ${formatFuelNumber(result.fuelLiters, 2)} ${ui.fuelUnit}`,
      `${ui.summaryPrice}: ${ui.currencyPrefix}${formatFuelNumber(result.fuelPrice, 2)} ${ui.priceUnit}`,
      `${ui.summaryConsumption}: ${formatFuelNumber(result.litersPer100Km, 2)} ${ui.consumptionUnit}`,
      `${ui.summaryLitersPerKm}: ${formatFuelNumber(result.litersPerKm, 4)} L/km`,
      `${ui.summaryCostPerKm}: ${formatFuelNumber(result.costPerKm, 3)} ${ui.currencyPerKm}`,
      `${ui.summaryTotalCost}: ${ui.currencyPrefix}${formatFuelNumber(result.totalCost, 2)}`,
      `${ui.summaryRating}: ${ui.ratingLabels[result.rating]} (${result.tier.label[language]})`,
      ui.summaryDisclaimer,
    ]
    return lines.join('\n')
  }, [result, ui, language])

  const handleApplyVehiclePreset = (preset: VehiclePreset) => {
    setTierId(preset.tierId)
    setConsumptionInput(preset.litersPer100Km.toFixed(1))
    if (mode === 'refuel') {
      const dist = preset.sampleDistanceKm
      const liters = (dist / 100) * preset.litersPer100Km
      setDistanceInput(String(dist))
      setFuelLitersInput(Number(liters.toFixed(2)).toString())
    } else if (!distanceInput.trim() || Number(distanceInput) <= 0) {
      setDistanceInput(String(preset.sampleDistanceKm))
    }
    if (!fuelPriceInput.trim()) {
      setFuelPriceInput(DEFAULT_FUEL_PRICE)
    }
  }

  const handleClear = () => {
    setFuelLitersInput('')
    setDistanceInput('')
    setConsumptionInput('')
    setFuelPriceInput(DEFAULT_FUEL_PRICE)
  }

  const getRatingBadgeClasses = (rating: FuelRatingLevel) => {
    if (rating === 'eco') {
      return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60'
    }
    if (rating === 'normal') {
      return 'bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60'
    }
    return 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60'
  }

  // Compute gauge indicator position (0% - 100%) and proportional zone widths relative to tier thresholds
  const gaugeMetrics = useMemo(() => {
    if (!result.ok) {
      return { percent: 0, ecoWidth: 38, normalWidth: 34, highWidth: 28 }
    }
    const maxScale = result.tier.normalMax * 1.4
    const ecoWidth = (result.tier.ecoMax / maxScale) * 100
    const normalWidth = ((result.tier.normalMax - result.tier.ecoMax) / maxScale) * 100
    const highWidth = Math.max(0, 100 - ecoWidth - normalWidth)
    const percent = Math.min(99, Math.max(1, (result.litersPer100Km / maxScale) * 100))
    return { percent, ecoWidth, normalWidth, highWidth }
  }, [result])

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Mode Switcher & Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl p-1 bg-gray-100 dark:bg-gray-800/80 border border-gray-200/80 dark:border-gray-700/70">
            <button
              type="button"
              onClick={() => setMode('refuel')}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-all ${
                mode === 'refuel'
                  ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              <Fuel className="w-4 h-4" />
              <span>{ui.modeRefuel}</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('trip')}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-all ${
                mode === 'trip'
                  ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              <Route className="w-4 h-4" />
              <span>{ui.modeTrip}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <CopyButton
              text={copyText}
              label={ui.copyResult}
              className="border border-gray-200 dark:border-gray-700"
            />
            <button
              type="button"
              onClick={handleClear}
              className="btn-ghost btn-sm inline-flex items-center gap-1.5 text-gray-600 dark:text-gray-300"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{ui.clear}</span>
            </button>
          </div>
        </div>

        {/* Input Card */}
        <div className="card p-5 sm:p-6 flex flex-col gap-5">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {mode === 'refuel' ? ui.modeRefuelDesc : ui.modeTripDesc}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {mode === 'refuel' ? (
              <>
                {/* Fuel Added (L) */}
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="fuel-liters-input" className="label text-xs flex items-center gap-1.5 mb-0">
                    <Droplets className="w-3.5 h-3.5 text-brand-500" />
                    <span>{ui.fuelAddedLabel}</span>
                  </label>
                  <div className="relative flex items-center">
                    <input
                      id="fuel-liters-input"
                      type="number"
                      step="any"
                      min="0"
                      value={fuelLitersInput}
                      onChange={e => setFuelLitersInput(e.target.value)}
                      placeholder="40"
                      className="input-field font-mono text-sm pr-12 w-full"
                    />
                    <span className="absolute right-3 text-xs font-mono text-gray-500 dark:text-gray-400 pointer-events-none">
                      {ui.fuelUnit}
                    </span>
                  </div>
                </div>

                {/* Distance Driven (km) */}
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="fuel-distance-input" className="label text-xs flex items-center gap-1.5 mb-0">
                    <MapPin className="w-3.5 h-3.5 text-brand-500" />
                    <span>{ui.distanceLabel}</span>
                  </label>
                  <div className="relative flex items-center">
                    <input
                      id="fuel-distance-input"
                      type="number"
                      step="any"
                      min="0"
                      value={distanceInput}
                      onChange={e => setDistanceInput(e.target.value)}
                      placeholder="500"
                      className="input-field font-mono text-sm pr-12 w-full"
                    />
                    <span className="absolute right-3 text-xs font-mono text-gray-500 dark:text-gray-400 pointer-events-none">
                      {ui.distanceUnit}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* Trip Distance (km) */}
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="trip-distance-input" className="label text-xs flex items-center gap-1.5 mb-0">
                    <MapPin className="w-3.5 h-3.5 text-brand-500" />
                    <span>{ui.tripDistanceLabel}</span>
                  </label>
                  <div className="relative flex items-center">
                    <input
                      id="trip-distance-input"
                      type="number"
                      step="any"
                      min="0"
                      value={distanceInput}
                      onChange={e => setDistanceInput(e.target.value)}
                      placeholder="500"
                      className="input-field font-mono text-sm pr-12 w-full"
                    />
                    <span className="absolute right-3 text-xs font-mono text-gray-500 dark:text-gray-400 pointer-events-none">
                      {ui.distanceUnit}
                    </span>
                  </div>
                </div>

                {/* Consumption (L/100km) */}
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="trip-consumption-input" className="label text-xs flex items-center gap-1.5 mb-0">
                    <Gauge className="w-3.5 h-3.5 text-brand-500" />
                    <span>{ui.consumptionLabel}</span>
                  </label>
                  <div className="relative flex items-center">
                    <input
                      id="trip-consumption-input"
                      type="number"
                      step="any"
                      min="0"
                      value={consumptionInput}
                      onChange={e => setConsumptionInput(e.target.value)}
                      placeholder="8.0"
                      className="input-field font-mono text-sm pr-20 w-full"
                    />
                    <span className="absolute right-3 text-xs font-mono text-gray-500 dark:text-gray-400 pointer-events-none">
                      {ui.consumptionUnit}
                    </span>
                  </div>
                </div>
              </>
            )}

            {/* Fuel Price */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="fuel-price-input" className="label text-xs flex items-center gap-1.5 mb-0">
                <Coins className="w-3.5 h-3.5 text-brand-500" />
                <span>{ui.fuelPriceLabel}</span>
              </label>
              <div className="relative flex items-center">
                <input
                  id="fuel-price-input"
                  type="number"
                  step="0.01"
                  min="0"
                  value={fuelPriceInput}
                  onChange={e => setFuelPriceInput(e.target.value)}
                  placeholder="7.50"
                  className="input-field font-mono text-sm pr-14 w-full"
                />
                <span className="absolute right-3 text-xs font-mono text-gray-500 dark:text-gray-400 pointer-events-none">
                  {ui.priceUnit}
                </span>
              </div>
            </div>
          </div>

          {/* Fuel Price Presets */}
          <div className="flex flex-col gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                <Fuel className="w-3.5 h-3.5 text-amber-500" />
                {ui.fuelPresetsLabel}
              </span>
              <span className="text-[11px] text-gray-500 dark:text-gray-400">{ui.fuelPresetsHint}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {FUEL_PRICE_PRESETS.map(preset => {
                const isSelected = Number(fuelPriceInput) === preset.price && fuelPriceInput.trim() !== ''
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setFuelPriceInput(preset.price.toFixed(2))}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors inline-flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-brand-50 text-brand-700 border-brand-300 dark:bg-brand-950/40 dark:text-brand-300 dark:border-brand-700'
                        : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100 dark:bg-gray-900/50 dark:text-gray-300 dark:border-gray-700/80 dark:hover:bg-gray-800'
                    }`}
                  >
                    <span>{preset.label[language]}</span>
                    <span className="font-mono opacity-80">
                      {ui.currencyPrefix}{preset.price.toFixed(2)}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Vehicle Presets & Displacement Tier */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-gray-100 dark:border-gray-800">
            {/* Common Vehicle Presets */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                <Car className="w-3.5 h-3.5 text-brand-500" />
                {ui.vehiclePresetsLabel}
              </span>
              <div className="flex flex-wrap gap-2">
                {VEHICLE_PRESETS.map(preset => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyVehiclePreset(preset)}
                    className="px-2.5 py-1.5 rounded-lg text-xs border border-gray-200 dark:border-gray-700/80 bg-white dark:bg-gray-900/50 text-gray-700 dark:text-gray-300 hover:border-brand-400 dark:hover:border-brand-600 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                  >
                    {preset.label[language]}
                  </button>
                ))}
              </div>
            </div>

            {/* Displacement Reference Tier */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-brand-500" />
                {ui.displacementLabel}
              </span>
              <div className="flex flex-wrap gap-2">
                {DISPLACEMENT_TIERS.map(tier => {
                  const active = tier.id === tierId
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setTierId(tier.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-brand-50 text-brand-700 border-brand-300 dark:bg-brand-950/40 dark:text-brand-300 dark:border-brand-700'
                          : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100 dark:bg-gray-900/50 dark:text-gray-300 dark:border-gray-700/80 dark:hover:bg-gray-800'
                      }`}
                    >
                      {tier.label[language]}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Error Display */}
        {'error' in result && (
          <div
            role="alert"
            className="card p-4 border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 flex items-start gap-2.5 text-sm text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{ui.errors[result.error]}</span>
          </div>
        )}

        {/* Result Display */}
        {result.ok && (
          <>
            {/* Hero Result Card */}
            <div className="card p-6 bg-gradient-to-br from-amber-50/70 via-white to-brand-50/40 dark:from-amber-950/20 dark:via-gray-900 dark:to-gray-900 border-amber-200/70 dark:border-amber-900/40">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                  <Gauge className="w-4 h-4" />
                  {result.mode === 'refuel' ? ui.heroRefuelTitle : ui.heroTripTitle}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${getRatingBadgeClasses(
                    result.rating
                  )}`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{ui.ratingLabels[result.rating]}</span>
                </span>
              </div>

              <div className="flex flex-wrap items-baseline justify-between gap-4">
                {result.mode === 'refuel' ? (
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <span className="text-4xl sm:text-5xl font-bold font-mono text-gray-900 dark:text-white tracking-tight">
                      {formatFuelNumber(result.litersPer100Km, 2)}
                    </span>
                    <span className="text-base font-mono font-medium text-gray-500 dark:text-gray-400">
                      {ui.consumptionUnit}
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <span className="text-4xl sm:text-5xl font-bold font-mono text-gray-900 dark:text-white tracking-tight">
                      {ui.currencyPrefix}
                      {formatFuelNumber(result.totalCost, 2)}
                    </span>
                    <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                      ({ui.statTotalFuel}:{' '}
                      <span className="font-mono text-gray-700 dark:text-gray-200">
                        {formatFuelNumber(result.fuelLiters, 2)} {ui.fuelUnit}
                      </span>
                      )
                    </span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600 dark:text-gray-300">
                  <span>
                    {ui.statCostPerKm}:{' '}
                    <strong className="font-mono text-gray-900 dark:text-gray-100">
                      {formatFuelNumber(result.costPerKm, 3)} {ui.currencyPerKm}
                    </strong>
                  </span>
                  <span>
                    {ui.statTotalCost}:{' '}
                    <strong className="font-mono text-gray-900 dark:text-gray-100">
                      {ui.currencyPrefix}
                      {formatFuelNumber(result.totalCost, 2)}
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Core 4-Stat Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="card p-4 flex flex-col gap-1">
                <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                  <Gauge className="w-3.5 h-3.5 text-brand-500" />
                  {ui.statConsumption}
                </span>
                <span className="text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  {formatFuelNumber(result.litersPer100Km, 2)}
                  <span className="text-xs font-normal text-gray-500 dark:text-gray-400 ml-1">
                    L/100km
                  </span>
                </span>
                <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                  {ui.statKmPerLiter}: {formatFuelNumber(result.kmPerLiter, 2)} km/L
                </span>
              </div>

              <div className="card p-4 flex flex-col gap-1">
                <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5 text-amber-500" />
                  {ui.statCostPerKm}
                </span>
                <span className="text-2xl font-bold font-mono text-amber-600 dark:text-amber-400">
                  {formatFuelNumber(result.costPerKm, 3)}
                  <span className="text-xs font-normal text-gray-500 dark:text-gray-400 ml-1">
                    {ui.currencyPerKm}
                  </span>
                </span>
                <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                  {ui.statCostPer100Km}: {formatFuelNumber(result.costPer100Km, 2)} {ui.currencyPer100Km}
                </span>
              </div>

              <div className="card p-4 flex flex-col gap-1">
                <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                  <Droplets className="w-3.5 h-3.5 text-cyan-500" />
                  {ui.statLitersPerKm}
                </span>
                <span className="text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  {formatFuelNumber(result.litersPerKm, 4)}
                  <span className="text-xs font-normal text-gray-500 dark:text-gray-400 ml-1">
                    L/km
                  </span>
                </span>
                <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                  {formatFuelNumber(result.distanceKm, 1)} km
                </span>
              </div>

              <div className="card p-4 flex flex-col gap-1">
                <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                  <Fuel className="w-3.5 h-3.5 text-emerald-500" />
                  {ui.statTotalCost}
                </span>
                <span className="text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  {ui.currencyPrefix}
                  {formatFuelNumber(result.totalCost, 2)}
                </span>
                <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                  {ui.statTotalFuel}: {formatFuelNumber(result.fuelLiters, 2)} {ui.fuelUnit}
                </span>
              </div>
            </div>

            {/* Fuel Efficiency Rating Card */}
            <div className="card p-5 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                  <Car className="w-4 h-4 text-brand-500" />
                  <span>{ui.ratingCardTitle}</span>
                  <span className="text-xs font-normal text-gray-500 dark:text-gray-400">
                    ({result.tier.label[language]})
                  </span>
                </h2>
                <span
                  className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${getRatingBadgeClasses(
                    result.rating
                  )}`}
                >
                  {ui.ratingLabels[result.rating]}
                </span>
              </div>

              <p className="text-xs text-gray-600 dark:text-gray-300">
                {ui.ratingDescriptions[result.rating]}
              </p>

              {/* Visual 3-zone bar */}
              <div className="relative pt-3 pb-1">
                <div className="h-2.5 w-full rounded-full overflow-hidden flex">
                  <div className="bg-emerald-400 dark:bg-emerald-500/80" style={{ width: `${gaugeMetrics.ecoWidth}%` }} />
                  <div className="bg-blue-400 dark:bg-blue-500/80" style={{ width: `${gaugeMetrics.normalWidth}%` }} />
                  <div className="bg-amber-400 dark:bg-amber-500/80" style={{ width: `${gaugeMetrics.highWidth}%` }} />
                </div>
                <div
                  className="absolute top-1.5 -translate-x-1/2 w-3.5 h-5 rounded-full bg-gray-900 dark:bg-white border-2 border-white dark:border-gray-900 shadow"
                  style={{ left: `${gaugeMetrics.percent}%` }}
                  title={`${formatFuelNumber(result.litersPer100Km, 2)} L/100km`}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400">
                <span className="font-mono">{result.tier.rangeNote[language]}</span>
                <span>{ui.ratingReferenceNote}</span>
              </div>
            </div>
          </>
        )}

        {/* Rules & Notes */}
        <div className="card p-4 bg-gray-50/70 dark:bg-gray-900/50 text-xs text-gray-600 dark:text-gray-400 flex flex-col gap-1.5">
          <div className="font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-brand-500" />
            <span>{ui.rulesTitle}</span>
          </div>
          <ul className="list-disc pl-5 space-y-1">
            {ui.rulesItems.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </ToolPage>
  )
}
