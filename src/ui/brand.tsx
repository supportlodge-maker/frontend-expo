import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { type ReactNode, useId } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, ClipPath, Defs, G, LinearGradient as SvgGradient, Path, Rect, Stop } from 'react-native-svg';

import { color, space } from './theme';

/** The SRR emblem: trishul, damaru and crescent moon in a gold ring. */
export function Emblem({ size = 40 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="20 20 68 68">
      <Circle cx={54} cy={54} r={32} fill={color.indigo} />
      <Circle cx={54} cy={54} r={30} fill="none" stroke={color.gold} strokeWidth={2.5} />
      <Circle cx={54} cy={54} r={26.5} fill="none" stroke={color.sunrise} strokeWidth={1} />
      <Path transform="translate(15.12 15.12) scale(0.72)" fill={color.gold} d="M52,40 L56,40 L56,86 L52,86 Z M54,20 L58.5,31 L56,33 L56,41 L52,41 L52,33 L49.5,31 Z M52,47 C43,47 38.5,40 38.5,31 L37,23 L43.5,30 C43.5,37 46.5,42 52,42 Z M56,47 C65,47 69.5,40 69.5,31 L71,23 L64.5,30 C64.5,37 61.5,42 56,42 Z" />
      <Path transform="translate(15.12 15.12) scale(0.72)" fill={color.sunrise} d="M46,56 L62,56 L55.5,62.5 L62,69 L46,69 L52.5,62.5 Z" />
      <Path transform="translate(15.12 15.12) scale(0.72)" fill={color.paper} d="M76,27 A11,11 0 0,1 76,49 A14,14 0 0,0 76,27 Z" />
    </Svg>
  );
}

/** Browsers look gradients up by name in the whole page, so every drawing needs its own names. */
const useDrawingId = () => useId().replace(/[^a-zA-Z0-9]/g, '');

const STARS: [number, number][] = [[730, 70], [792, 128], [850, 44], [905, 100], [968, 36], [1120, 52], [1168, 118], [1330, 116], [1392, 40], [120, 60], [260, 120], [420, 48], [560, 96], [690, 30]];

/** Mount Kailash at first light, the same drawing as the website's front page. On phones the view centres on the peak. */
export function Dawn() {
  const wide = useWindowDimensions().width > 700;
  const id = useDrawingId();
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox={wide ? '0 0 1440 520' : '455 20 640 440'} preserveAspectRatio="xMidYMax slice">
      <Defs>
        <SvgGradient id={`dawn${id}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#15215A" /><Stop offset="0.55" stopColor="#4A4FA5" /><Stop offset="0.82" stopColor="#EF8A4A" /><Stop offset="1" stopColor="#FFC27A" /></SvgGradient>
        <SvgGradient id={`lake${id}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#F0A06A" /><Stop offset="1" stopColor="#24357F" /></SvgGradient>
        <ClipPath id={`peak${id}`}><Path d="M770 372 L905 214 Q930 176 960 146 Q992 98 1030 92 Q1072 96 1098 142 Q1130 176 1152 214 L1290 372Z" /></ClipPath>
      </Defs>
      <Rect width={1440} height={520} fill={`url(#dawn${id})`} />
      {STARS.map(([x, y]) => <Circle key={x} cx={x} cy={y} r={1.8} fill="#FFFFFF" opacity={0.8} />)}
      <Path d="M1262 88 a34 34 0 1 0 22 60 a40 40 0 0 1 -22 -60Z" fill="#ffe9c2" />
      <Path d="M0 330 L120 262 L210 300 L330 226 L450 300 L560 250 L690 318 L830 262 L960 320 L1180 250 L1300 306 L1440 248 V400 H0Z" fill="#6d62ad" />
      <G clipPath={`url(#peak${id})`}><Rect x={760} y={80} width={540} height={300} fill="#f5efe9" />
      <Path d="M1030 92 L1062 170 L1036 236 L1078 300 L1050 380 H1300 V80Z" fill="#9aa3d6" />
      <Path d="M880 250 Q960 232 1036 236 L1030 248 Q960 246 868 266Z M850 290 Q950 268 1060 274 L1054 288 Q950 284 834 308Z M930 190 Q980 178 1056 184 L1050 194 Q980 190 918 206Z" fill="#7d86c4" opacity={.75} />
      <Path d="M1062 176 Q1110 178 1140 200 L1150 214 Q1110 192 1058 190Z M1046 240 Q1130 240 1180 262 L1196 280 Q1130 254 1050 254Z M1076 300 Q1160 296 1240 322 L1258 340 Q1160 312 1072 314Z" fill="#5c67ab" opacity={.8} />
      <Path d="M760 380 L850 330 Q940 350 1040 336 T1290 344 V390 H760Z" fill="#5a5fa8" /></G>
      <Path d="M0 372 Q160 318 330 352 T700 356 T1040 358 T1440 330 V430 H0Z" fill="#34408c" />
      <Rect y={396} width={1440} height={124} fill={`url(#lake${id})`} />
      <Path d="M900 398 L1030 486 L1170 398Z" fill="#f5efe9" opacity={.28} />
      <Rect x={520} y={418} width={150} height={2.5} rx={1} fill="#ffe0b8" opacity={.5} />
      <Rect x={760} y={440} width={210} height={2.5} rx={1} fill="#ffe0b8" opacity={.5} />
      <Rect x={1080} y={430} width={170} height={2.5} rx={1} fill="#ffe0b8" opacity={.5} />
      <Rect x={1240} y={456} width={130} height={2.5} rx={1} fill="#ffe0b8" opacity={.5} />
      <Rect x={620} y={470} width={180} height={2.5} rx={1} fill="#ffe0b8" opacity={.5} />
      <G transform={wide ? undefined : 'translate(390 0)'}>
        <Path d="M0 400 Q140 372 300 392 T560 430 Q430 474 0 520Z" fill="#141c4c" />
        <G><Rect x={150} y={318} width={150} height={82} fill="#222d6b" />
        <Rect x={262} y={318} width={38} height={82} fill="#1a2358" />
        <Path d="M138 320 L225 284 L312 320Z" fill="#c2410c" />
        <Path d="M225 284 L312 320 H262Z" fill="#96330a" />
        <G><Rect x={166} y={332} width={16} height={18} fill="#ffc861" />
        <Rect x={166} y={364} width={16} height={18} fill="#ffc861" /></G>
        <G><Rect x={194} y={332} width={16} height={18} fill="#ffc861" />
        <Rect x={194} y={364} width={16} height={18} fill="#ffe6ad" /></G>
        <G><Rect x={222} y={332} width={16} height={18} fill="#ffc861" />
        <Rect x={222} y={364} width={16} height={18} fill="#ffc861" /></G>
        <Rect x={272} y={366} width={18} height={34} fill="#ffc861" />
        <Path d="M96 402 V356" stroke="#0e1438" strokeWidth={6} />
        <Path d="M96 300 L122 366 H70Z M96 276 L114 328 H78Z" fill="#0e1438" />
        <Path d="M352 408 V376" stroke="#0e1438" strokeWidth={5} />
        <Path d="M352 330 L374 384 H330Z" fill="#0e1438" /></G>
      </G>
    </Svg>
  );
}

/** Header of the main screens. `scene` draws the mountain; without it the header is plain night sky. */
export function Hero({ children, tall, scene }: { children: ReactNode; tall?: boolean; scene?: boolean }) {
  const inset = useSafeAreaInsets();
  return (
    <View style={{ overflow: 'hidden' }}>
      <LinearGradient colors={['#101A47', '#1B2A6B', '#2F3F93']} style={StyleSheet.absoluteFill} />
      {scene ? <Dawn /> : null}
      <View style={{ paddingTop: inset.top + space.l, paddingHorizontal: space.l, paddingBottom: tall ? (scene ? 124 : 72) : space.xl, gap: space.m, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
        {children}
      </View>
    </View>
  );
}

const LOOKS = [
  { sky: ['#C2410C', '#F59E0B'], base: '#C2410C', awning: '#F57C00' },
  { sky: ['#1B2A6B', '#7C86D8'], base: '#1B2A6B', awning: '#D4A72C' },
  { sky: ['#0F5F59', '#5DBFA8'], base: '#0F5F59', awning: '#F0A93B' },
  { sky: ['#6B1D45', '#E58A8A'], base: '#7A1F4B', awning: '#F0A93B' },
  { sky: ['#1D5C99', '#A9D3EF'], base: '#1F4E86', awning: '#F57C00' },
] as const;

/** Drawn cover for lodges that have no photo yet: the website's building, with its own colours for each lodge. */
function TownScene({ seed }: { seed: number }) {
  const n = Math.abs(seed - 1) % LOOKS.length;
  const { sky, base, awning } = LOOKS[n]!;
  const id = `sky${useDrawingId()}`;
  return (
    <Svg width="100%" height="100%" viewBox="0 0 320 200" preserveAspectRatio="xMidYMax slice">
      <Defs><SvgGradient id={id} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={sky[0]} /><Stop offset="1" stopColor={sky[1]} /></SvgGradient></Defs>
      <Rect x={-320} width={960} height={200} fill={`url(#${id})`} />
      <Circle cx={62} cy={58} r={22} fill="#FFFFFF" opacity={0.85} />
      <Path d="M-320 150 Q-220 90 -120 134 T0 150 Q40 96 84 128 T170 112 T250 124 T320 100 Q420 84 500 130 T640 110 V200 H-320Z" fill="#FFFFFF" opacity={0.16} />
      <Path d="M-320 150 Q-160 120 0 166 Q60 128 130 152 T320 140 T640 150 V200 H-320Z" fill={base} opacity={0.45} />
      <Rect x={254} y={84} width={34} height={94} fill="#D9DCEC" />
      <Rect x={98} y={50} width={156} height={128} fill="#FBFAF7" />
      <Rect x={242} y={50} width={12} height={128} fill="#E6E7F0" />
      <Rect x={93} y={44} width={166} height={8} fill={base} />
      {Array.from({ length: 24 }, (_, i) => i).filter((i) => i !== 20 && i !== 21).map((i) => {
        const x = 107 + (i % 6) * 24;
        const y = 62 + Math.floor(i / 6) * 27;
        return <G key={i}><Rect x={x} y={y} width={13} height={16} rx={1.5} fill={(i + n) % 3 === 1 ? '#F7B84B' : '#46558F'} /><Rect x={x - 2} y={y + 16} width={17} height={2} fill={base} opacity={0.5} /></G>;
      })}
      <Path d="M160 178 V152 a16 16 0 0 1 32 0 V178Z" fill={base} />
      <Path d="M154 148 H198 L204 156 H148Z" fill={awning} />
      <Path d="M-320 178 H640 V200 H-320Z" fill={base} />
      {[46, 302, -60, 380].map((x) => <G key={x}><Path d={`M${x} 180 V150`} stroke="#3F2A1D" strokeWidth={4} /><Circle cx={x} cy={138} r={18} fill="#1F6B4A" /><Circle cx={x - 8} cy={146} r={12} fill="#185A3D" /></G>)}
    </Svg>
  );
}

/** The second drawing: a small house below the hills. */
function HillScene({ seed }: { seed: number }) {
  const { sky, base, awning } = LOOKS[Math.abs(Math.floor(seed / 2)) % LOOKS.length]!;
  const id = `hill${useDrawingId()}`;
  return (
    <Svg width="100%" height="100%" viewBox="0 0 320 200" preserveAspectRatio="xMidYMax slice">
      <Defs><SvgGradient id={id} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={sky[0]} /><Stop offset="1" stopColor={sky[1]} /></SvgGradient></Defs>
      <Rect x={-320} width={960} height={200} fill={`url(#${id})`} />
      <Circle cx={252} cy={48} r={18} fill="#FFFFFF" opacity={0.85} />
      <Path d="M-320 160 L-180 80 L-60 150 L60 62 L128 118 L196 50 L330 150 L460 70 L640 160 V200 H-320Z" fill="#FFFFFF" opacity={0.2} />
      <Path d="M196 50 L222 72 L206 78 L194 70 L180 79 L172 71Z M60 62 L80 78 L66 84 L56 76 L42 80 L44 76Z" fill="#FFFFFF" opacity={0.7} />
      <Path d="M-320 170 Q-120 110 40 156 T320 136 T640 160 V200 H-320Z" fill={base} opacity={0.55} />
      <Rect x={96} y={104} width={128} height={76} fill="#FBFAF7" />
      <Rect x={192} y={104} width={32} height={76} fill="#E3E5F0" />
      <Path d="M84 106 L160 62 L236 106Z" fill={base} />
      <Path d="M160 62 L236 106 H192Z" fill="#101A47" opacity={0.25} />
      <Rect x={150} y={80} width={20} height={16} rx={2} fill="#F7B84B" />
      {[108, 134, 200].map((x) => <G key={x}><Rect x={x} y={118} width={15} height={17} rx={1.5} fill={x === 134 ? '#46558F' : '#F7B84B'} /><Rect x={x} y={146} width={15} height={17} rx={1.5} fill={x === 134 ? '#F7B84B' : '#46558F'} /></G>)}
      <Path d="M160 180 V148 h22 V180Z" fill={base} />
      <Path d="M154 144 H188 L192 150 H150Z" fill={awning} />
      <Path d="M-320 178 Q160 168 640 178 V200 H-320Z" fill={base} />
      {[58, 262, 290].map((x) => <Path key={x} d={`M${x} 182 V172 M${x} 118 L${x + 18} 172 H${x - 18}Z`} fill="#16543A" stroke="#3F2A1D" strokeWidth={x === 290 ? 0 : 1} />)}
    </Svg>
  );
}

export function LodgePicture({ url, seed, height, round = 0 }: { url?: string | null; seed: number; height: number | `${number}%`; round?: number }) {
  return (
    <View style={{ height, width: '100%', borderRadius: round, overflow: 'hidden', backgroundColor: color.indigoTint }}>
      {seed % 2 ? <TownScene seed={seed} /> : <HillScene seed={seed} />}
      {url ? <Image source={{ uri: url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} /> : null}
    </View>
  );
}
