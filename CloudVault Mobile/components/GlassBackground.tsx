import React, { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Svg, {
  ClipPath,
  Defs,
  LinearGradient as SvgLinearGradient,
  Mask,
  Path,
  RadialGradient as SvgRadialGradient,
  Rect,
  Stop,
} from "react-native-svg";

type Props = {
  children?: ReactNode;
  /** 0 = full colour, 1 = black. A little dimming keeps text easy to read. */
  dim?: number;
};

/* Every shape of the background is drawn on a 478 x 1005 canvas and scaled to cover the screen. */
const PATHS = {
  ribbon1: "M0 398 C8.3 391.7 33.3 370 50 360 C66.7 350 83.3 345 100 338 C116.7 331 133.3 324.3 150 318 C166.7 311.7 183.3 307.2 200 300 C216.7 292.8 233.3 283.3 250 275 C266.7 266.7 285 258.3 300 250 C315 241.7 326.7 233.3 340 225 C353.3 216.7 366.7 210.8 380 200 C393.3 189.2 407.5 175 420 160 C432.5 145 445.3 128 455 110 C464.7 92 474.2 61.7 478 52 L478 222  L478 222 C473.3 226.7 463 239.5 450 250 C437 260.5 416.7 274.7 400 285 C383.3 295.3 362.5 305 350 312 C337.5 319 333.3 321.5 325 327 C316.7 332.5 308.3 340 300 345 C291.7 350 283.3 353.3 275 357 C266.7 360.7 254.2 365.3 250 367 L250 367 C245.8 367.3 233.3 368.5 225 369 C216.7 369.5 208.3 370.3 200 370 C191.7 369.7 183.3 368.3 175 367 C166.7 365.7 158.3 363.7 150 362 C141.7 360.3 133.3 358 125 357 C116.7 356 110.8 354.5 100 356 C89.2 357.5 72.5 361.2 60 366 C47.5 370.8 35 379.7 25 385 C15 390.3 4.2 395.8 0 398 Z",
  gold1: "M200 300 C208.3 295.8 233.3 283.3 250 275 C266.7 266.7 285 258.3 300 250 C315 241.7 326.7 233.3 340 225 C353.3 216.7 366.7 210.8 380 200 C393.3 189.2 407.5 175 420 160 C432.5 145 445.3 128 455 110 C464.7 92 474.2 61.7 478 52 L478 222  L478 222 C473.3 226.7 463 239.5 450 250 C437 260.5 416.7 274.7 400 285 C383.3 295.3 362.5 305 350 312 C337.5 319 333.3 321.5 325 327 C316.7 332.5 308.3 340 300 345 C291.7 350 283.3 353.3 275 357 C266.7 360.7 254.2 365.3 250 367 L250 367 C245.8 367.3 233.3 368.5 225 369 C216.7 369.5 204.2 369.8 200 370 Z",
  lobe: "M0 398 C4.2 395.8 15 390.3 25 385 C35 379.7 47.5 370.8 60 366 C72.5 361.2 89.2 357.5 100 356 C110.8 354.5 116.7 356 125 357 C133.3 358 141.7 360.3 150 362 C158.3 363.7 166.7 365.7 175 367 C183.3 368.3 192.2 369.8 200 370 C207.8 370.2 218.3 368.3 222 368 L222 368 C216.7 371 201.2 380.3 190 386 C178.8 391.7 164.7 397 155 402 C145.3 407 138.5 410.3 132 416 C125.5 421.7 120.2 427.7 116 436 C111.8 444.3 110 455.3 107 466 C104 476.7 99.5 494.3 98 500 L0 520  Z",
  blue1: "M478 222 C473.3 226.7 463 239.5 450 250 C437 260.5 416.7 274.7 400 285 C383.3 295.3 362.5 305 350 312 C337.5 319 333.3 321.5 325 327 C316.7 332.5 308.3 340 300 345 C291.7 350 283.3 353.3 275 357 C266.7 360.7 257.2 362.7 250 367 C242.8 371.3 237.8 377.8 232 383 C226.2 388.2 220.3 393.3 215 398 C209.7 402.7 202.5 408.8 200 411 L200 411 C208.3 407.8 233.3 398 250 392 C266.7 386 283.3 380.8 300 375 C316.7 369.2 333.3 364 350 357 C366.7 350 383.3 342.5 400 333 C416.7 323.5 437 308.5 450 300 C463 291.5 473.3 285 478 282 L478 222  Z",
  neonA: "M0 562 C8.3 553.3 33.3 524.5 50 510 C66.7 495.5 85.8 485 100 475 C114.2 465 126.7 455.8 135 450 C143.3 444.2 139.2 446.7 150 440 C160.8 433.3 183.3 418 200 410 C216.7 402 233.3 397.8 250 392 C266.7 386.2 283.3 380.8 300 375 C316.7 369.2 333.3 364 350 357 C366.7 350 383.3 342.5 400 333 C416.7 323.5 437 308.5 450 300 C463 291.5 473.3 285 478 282",
  topEdgeL: "M0 398 C8.3 391.7 33.3 370 50 360 C66.7 350 83.3 345 100 338 C116.7 331 133.3 324.3 150 318 C166.7 311.7 183.3 307.2 200 300 C216.7 292.8 241.7 279.2 250 275",
  topEdgeR: "M250 275 C258.3 270.8 285 258.3 300 250 C315 241.7 326.7 233.3 340 225 C353.3 216.7 366.7 210.8 380 200 C393.3 189.2 407.5 175 420 160 C432.5 145 445.3 128 455 110 C464.7 92 474.2 61.7 478 52",
  lobeEdge: "M0 398 C4.2 395.8 15 390.3 25 385 C35 379.7 47.5 370.8 60 366 C72.5 361.2 89.2 357.5 100 356 C110.8 354.5 116.7 356 125 357 C133.3 358 141.7 360.3 150 362 C158.3 363.7 166.7 365.7 175 367 C183.3 368.3 191.7 369.7 200 370 C208.3 370.3 216.7 369.5 225 369 C233.3 368.5 245.8 367.3 250 367",
  lobeInner: "M222 368 C216.7 371 201.2 380.3 190 386 C178.8 391.7 164.7 397 155 402 C145.3 407 138.5 410.3 132 416 C125.5 421.7 120.2 427.7 116 436 C111.8 444.3 110 455.3 107 466 C104 476.7 99.5 494.3 98 500",
  gold1Lower: "M478 222 C473.3 226.7 463 239.5 450 250 C437 260.5 416.7 274.7 400 285 C383.3 295.3 362.5 305 350 312 C337.5 319 333.3 321.5 325 327 C316.7 332.5 308.3 340 300 345 C291.7 350 283.3 353.3 275 357 C266.7 360.7 254.2 365.3 250 367",
  lobe2: "M150 655 C154.2 651.8 168.3 643.2 175 636 C181.7 628.8 185.8 620.7 190 612 C194.2 603.3 196.3 593.3 200 584 C203.7 574.7 207.3 565.3 212 556 C216.7 546.7 221.7 537.2 228 528 C234.3 518.8 242.2 509 250 501 C257.8 493 266.7 486.3 275 480 C283.3 473.7 291.7 467.8 300 463 C308.3 458.2 316.7 454.7 325 451 C333.3 447.3 341.7 445.5 350 441 C358.3 436.5 366.7 430.7 375 424 C383.3 417.3 391.7 410 400 401 C408.3 392 416.7 380 425 370 C433.3 360 441.2 351.7 450 341 C458.8 330.3 473.3 311.8 478 306 L478 475  L478 475 C473.3 478.7 463 487.8 450 497 C437 506.2 416.7 520.2 400 530 C383.3 539.8 366.7 547.7 350 556 C333.3 564.3 312.5 573.7 300 580 C287.5 586.3 283.3 589.7 275 594 C266.7 598.3 258.3 601.7 250 606 C241.7 610.3 233.3 615.3 225 620 C216.7 624.7 208.3 629.7 200 634 C191.7 638.3 183.3 642.5 175 646 C166.7 649.5 154.2 653.5 150 655 Z",
  neonB: "M0 727 C5.8 726 22.5 724.3 35 721 C47.5 717.7 60 715.2 75 707 C90 698.8 112.5 681 125 672 C137.5 663 141.7 659.3 150 653 C158.3 646.7 168.3 641.2 175 634 C181.7 626.8 185.8 618.5 190 610 C194.2 601.5 196.3 592 200 583 C203.7 574 207.3 565.2 212 556 C216.7 546.8 221.7 537.3 228 528 C234.3 518.7 242.2 507.8 250 500 C257.8 492.2 266.7 486.8 275 481 C283.3 475.2 295.8 467.7 300 465",
  gold2Upper: "M300 463 C304.2 461 316.7 454.7 325 451 C333.3 447.3 341.7 445.5 350 441 C358.3 436.5 366.7 430.7 375 424 C383.3 417.3 391.7 410 400 401 C408.3 392 416.7 380 425 370 C433.3 360 441.2 351.7 450 341 C458.8 330.3 473.3 311.8 478 306",
  gold2Lower: "M478 475 C473.3 478.7 463 487.8 450 497 C437 506.2 416.7 520.2 400 530 C383.3 539.8 366.7 547.7 350 556 C333.3 564.3 312.5 573.7 300 580 C287.5 586.3 283.3 589.7 275 594 C266.7 598.3 258.3 601.7 250 606 C241.7 610.3 233.3 615.3 225 620 C216.7 624.7 208.3 629.7 200 634 C191.7 638.3 179.2 644 175 646",
  blue2: "M478 505 C471.7 508.7 453 519 440 527 C427 535 415 543 400 553 C385 563 366.7 573.8 350 587 C333.3 600.2 315 616.2 300 632 C285 647.8 272 663.2 260 682 C248 700.8 236.7 723.7 228 745 C219.3 766.3 214 790.5 208 810 C202 829.5 194.7 853.3 192 862 L188 888  L188 888 C189.2 884.2 191.3 874.7 195 865 C198.7 855.3 205 840.8 210 830 C215 819.2 218.3 811.7 225 800 C231.7 788.3 241.7 770.8 250 760 C258.3 749.2 266.7 743.3 275 735 C283.3 726.7 291.7 718.3 300 710 C308.3 701.7 316.7 692.5 325 685 C333.3 677.5 341.7 670.8 350 665 C358.3 659.2 366.7 654.8 375 650 C383.3 645.2 387.5 642.8 400 636 C412.5 629.2 437 616.2 450 609 C463 601.8 473.3 595.7 478 593 L478 505  Z",
  blue2Rim: "M478 593 C473.3 595.7 463 601.8 450 609 C437 616.2 412.5 629.2 400 636 C387.5 642.8 383.3 645.2 375 650 C366.7 654.8 358.3 659.2 350 665 C341.7 670.8 333.3 677.5 325 685 C316.7 692.5 308.3 701.7 300 710 C291.7 718.3 283.3 726.7 275 735 C266.7 743.3 258.3 749.2 250 760 C241.7 770.8 231.7 788.3 225 800 C218.3 811.7 215 819.2 210 830 C205 840.8 198.7 855.3 195 865 C191.3 874.7 189.2 884.2 188 888",
  ringBand: "M0 698 C6.7 701 23.3 710.2 40 716 C56.7 721.8 81.7 728.8 100 733 C118.3 737.2 133.3 739.3 150 741 C166.7 742.7 183.3 742.8 200 743 C216.7 743.2 233.3 742.8 250 742 C266.7 741.2 283.3 740.7 300 738 C316.7 735.3 333.3 731.3 350 726 C366.7 720.7 383.3 712.7 400 706 C416.7 699.3 437 690.7 450 686 C463 681.3 473.3 679.3 478 678 L478 718  L478 718 C473.3 720 463 725.3 450 730 C437 734.7 416.7 741 400 746 C383.3 751 366.7 756.3 350 760 C333.3 763.7 316.7 765.7 300 768 C283.3 770.3 266.7 773 250 774 C233.3 775 216.7 774.5 200 774 C183.3 773.5 166.7 772.3 150 771 C133.3 769.7 115 768.7 100 766 C85 763.3 76.7 759.3 60 755 C43.3 750.7 10 742.5 0 740 Z",
  ringCore: "M0 722 C5 722 20 720.7 30 722 C40 723.3 48.3 726.3 60 730 C71.7 733.7 85 740.3 100 744 C115 747.7 133.3 750.2 150 752 C166.7 753.8 183.3 754.5 200 755 C216.7 755.5 233.3 755.7 250 755 C266.7 754.3 283.3 753.5 300 751 C316.7 748.5 333.3 745.8 350 740 C366.7 734.2 383.3 722.7 400 716 C416.7 709.3 437 704.2 450 700 C463 695.8 473.3 692.5 478 691",
  ringS: "M0 735 C10 737.8 43.3 747.2 60 752 C76.7 756.8 85 760.8 100 764 C115 767.2 133.3 769.3 150 771 C166.7 772.7 183.3 773.5 200 774 C216.7 774.5 233.3 775 250 774 C266.7 773 283.3 770.3 300 768 C316.7 765.7 333.3 763.7 350 760 C366.7 756.3 383.3 751 400 746 C416.7 741 437 734.7 450 730 C463 725.3 473.3 720 478 718",
};

/**
 * Shared glass background for every screen.
 * Usage:  <GlassBackground> ...your screen... </GlassBackground>
 */
export default function GlassBackground({ children, dim = 0.22 }: Props) {
  return (
    <View style={styles.root}>
      <Svg
        style={StyleSheet.absoluteFill}
        width="100%"
        height="100%"
        viewBox="0 0 478 1005"
        preserveAspectRatio="xMidYMid slice"
        pointerEvents="none"
      >
      <Defs>
      <SvgLinearGradient id="baseV" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1005"><Stop offset="0" stopColor="#000f28"/><Stop offset="0.55" stopColor="#00141f"/><Stop offset="1" stopColor="#000a14"/></SvgLinearGradient>
      <SvgRadialGradient id="glowGreenTL" gradientUnits="userSpaceOnUse" cx="0" cy="40" r="470" fx="0" fy="40"><Stop offset="0" stopColor="#055a15"/><Stop offset="0.22" stopColor="#034418"/><Stop offset="0.4" stopColor="#01281f"/><Stop offset="0.62" stopColor="#001a22" stopOpacity="0.6"/><Stop offset="1" stopColor="#001a22" stopOpacity="0"/></SvgRadialGradient>
      <SvgRadialGradient id="glowGreenBot" gradientUnits="userSpaceOnUse" cx="360" cy="1005" r="300" fx="360" fy="1005"><Stop offset="0" stopColor="#044a30" stopOpacity="0.95"/><Stop offset="0.6" stopColor="#023a2a" stopOpacity="0.5"/><Stop offset="1" stopColor="#023a2a" stopOpacity="0"/></SvgRadialGradient>
      <SvgRadialGradient id="glowTealBot" gradientUnits="userSpaceOnUse" cx="478" cy="1000" r="300" fx="478" fy="1000"><Stop offset="0" stopColor="#066070" stopOpacity="0.95"/><Stop offset="0.5" stopColor="#04505c" stopOpacity="0.7"/><Stop offset="1" stopColor="#04505c" stopOpacity="0"/></SvgRadialGradient>
      <SvgRadialGradient id="glowGreenMid" gradientUnits="userSpaceOnUse" cx="30" cy="790" r="210" fx="30" fy="790"><Stop offset="0" stopColor="#06501f" stopOpacity="0.85"/><Stop offset="1" stopColor="#06501f" stopOpacity="0"/></SvgRadialGradient>
      <SvgLinearGradient id="r1Cross" gradientUnits="userSpaceOnUse" x1="181.5" y1="293.6" x2="234" y2="378.7"><Stop offset="0" stopColor="#05951f"/><Stop offset="0.08" stopColor="#04701f"/><Stop offset="0.22" stopColor="#034d20"/><Stop offset="0.45" stopColor="#014022"/><Stop offset="1" stopColor="#033a1a"/></SvgLinearGradient>
      <SvgLinearGradient id="g1Cross" gradientUnits="userSpaceOnUse" x1="186.7" y1="302.1" x2="237.8" y2="384.7"><Stop offset="0" stopColor="#f5dd70"/><Stop offset="0.1" stopColor="#e0b020"/><Stop offset="0.25" stopColor="#c99100"/><Stop offset="0.5" stopColor="#a87400"/><Stop offset="0.65" stopColor="#9a6a00"/><Stop offset="0.82" stopColor="#8e6607"/><Stop offset="0.95" stopColor="#b78508"/><Stop offset="1" stopColor="#e0a818"/></SvgLinearGradient>
      <SvgLinearGradient id="b1Cross" gradientUnits="userSpaceOnUse" x1="232.5" y1="376.1" x2="258.8" y2="418.7"><Stop offset="0" stopColor="#244b5c"/><Stop offset="0.2" stopColor="#013e72"/><Stop offset="0.45" stopColor="#01569f"/><Stop offset="0.7" stopColor="#0070d4"/><Stop offset="0.92" stopColor="#2da8f0"/><Stop offset="1" stopColor="#8fd8ff"/></SvgLinearGradient>
      <SvgLinearGradient id="lobeV" gradientUnits="userSpaceOnUse" x1="0" y1="356" x2="0" y2="500"><Stop offset="0" stopColor="#0a8a26"/><Stop offset="0.17" stopColor="#099c2a"/><Stop offset="0.34" stopColor="#06702a" stopOpacity="0.9"/><Stop offset="0.58" stopColor="#023a22" stopOpacity="0.6"/><Stop offset="1" stopColor="#022e22" stopOpacity="0"/></SvgLinearGradient>
      <SvgLinearGradient id="neonAG" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="478" y2="0"><Stop offset="0" stopColor="#4dff4a"/><Stop offset="0.2" stopColor="#7dffa0"/><Stop offset="0.42" stopColor="#6ef0d0"/><Stop offset="0.62" stopColor="#3fc4f4"/><Stop offset="1" stopColor="#4ab8fa"/></SvgLinearGradient>
      <SvgLinearGradient id="g2Cross" gradientUnits="userSpaceOnUse" x1="350.8" y1="431.2" x2="414" y2="509"><Stop offset="0" stopColor="#c9a518"/><Stop offset="0.1" stopColor="#ad7c03"/><Stop offset="0.3" stopColor="#a87000"/><Stop offset="0.5" stopColor="#966200"/><Stop offset="0.7" stopColor="#9a6a02"/><Stop offset="0.85" stopColor="#c58e00"/><Stop offset="0.95" stopColor="#f0b800"/><Stop offset="1" stopColor="#fff070"/></SvgLinearGradient>
      <SvgLinearGradient id="lobe2V" gradientUnits="userSpaceOnUse" x1="0" y1="480" x2="0" y2="660"><Stop offset="0" stopColor="#2f6a23"/><Stop offset="0.5" stopColor="#2a6422"/><Stop offset="1" stopColor="#1c5a20"/></SvgLinearGradient>
      <SvgLinearGradient id="neonBG" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="300" y2="0"><Stop offset="0" stopColor="#9bff60"/><Stop offset="0.4" stopColor="#50ff30"/><Stop offset="0.8" stopColor="#3fe830" stopOpacity="0.8"/><Stop offset="1" stopColor="#3fe830" stopOpacity="0.1"/></SvgLinearGradient>
      <SvgLinearGradient id="b2Cross" gradientUnits="userSpaceOnUse" x1="367.2" y1="571.2" x2="406" y2="631.7"><Stop offset="0" stopColor="#01152c" stopOpacity="0"/><Stop offset="0.6" stopColor="#013a6a" stopOpacity="0.12"/><Stop offset="0.9" stopColor="#03509a" stopOpacity="0.25"/><Stop offset="1" stopColor="#1a90f0" stopOpacity="0.35"/></SvgLinearGradient>
      <SvgLinearGradient id="b2RimG" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="478" y2="0"><Stop offset="0" stopColor="#2f9bff" stopOpacity="0.1"/><Stop offset="0.4" stopColor="#2f9bff" stopOpacity="0.6"/><Stop offset="1" stopColor="#1aa0ff"/></SvgLinearGradient>
      <SvgLinearGradient id="ringFill" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="478" y2="0"><Stop offset="0" stopColor="#22d010" stopOpacity="0.9"/><Stop offset="0.4" stopColor="#16b028" stopOpacity="0.85"/><Stop offset="0.62" stopColor="#14a080" stopOpacity="0.8"/><Stop offset="0.85" stopColor="#0f8ac0" stopOpacity="0.8"/><Stop offset="1" stopColor="#1090d0" stopOpacity="0.8"/></SvgLinearGradient>
      <SvgLinearGradient id="ringCoreG" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="478" y2="0"><Stop offset="0" stopColor="#b6ff80"/><Stop offset="0.3" stopColor="#a8ffa0"/><Stop offset="0.6" stopColor="#9af0d0"/><Stop offset="0.8" stopColor="#8ee6ff"/><Stop offset="1" stopColor="#b4f0ff"/></SvgLinearGradient>
      <SvgLinearGradient id="ringGlowG" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="478" y2="0"><Stop offset="0" stopColor="#22e010"/><Stop offset="0.3" stopColor="#20d030"/><Stop offset="0.6" stopColor="#18c8a0"/><Stop offset="0.8" stopColor="#18a8e0"/><Stop offset="1" stopColor="#20b0f0"/></SvgLinearGradient>
      <SvgRadialGradient id="flare" gradientUnits="userSpaceOnUse" cx="35" cy="721" r="46" fx="35" fy="721"><Stop offset="0" stopColor="#f2ffe0"/><Stop offset="0.2" stopColor="#b6ff7a" stopOpacity="0.85"/><Stop offset="0.55" stopColor="#3dd81a" stopOpacity="0.35"/><Stop offset="1" stopColor="#3dd81a" stopOpacity="0"/></SvgRadialGradient>
      <SvgLinearGradient id="goldRim1" gradientUnits="userSpaceOnUse" x1="250" y1="0" x2="478" y2="0"><Stop offset="0" stopColor="#b5e05a" stopOpacity="0.2"/><Stop offset="0.4" stopColor="#f5dc6a" stopOpacity="0.9"/><Stop offset="1" stopColor="#f8e27a"/></SvgLinearGradient>
      <SvgLinearGradient id="greenRim" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="260" y2="0"><Stop offset="0" stopColor="#34c24a" stopOpacity="0.7"/><Stop offset="1" stopColor="#b5e05a" stopOpacity="0.8"/></SvgLinearGradient>
      <SvgLinearGradient id="goldRim2" gradientUnits="userSpaceOnUse" x1="280" y1="0" x2="478" y2="0"><Stop offset="0" stopColor="#d9b040" stopOpacity="0.1"/><Stop offset="0.5" stopColor="#e8c050" stopOpacity="0.7"/><Stop offset="1" stopColor="#f5d870"/></SvgLinearGradient>
      <ClipPath id="clipR1">
      <Path d={PATHS.ribbon1}/></ClipPath>
      <SvgLinearGradient id="mg1G" gradientUnits="userSpaceOnUse" x1="195" y1="0" x2="365" y2="0"><Stop offset="0" stopColor="#000"/><Stop offset="0.7" stopColor="#fff" stopOpacity="1" /><Stop offset="1" stopColor="#fff"/></SvgLinearGradient>
      <Mask id="mg1" maskUnits="userSpaceOnUse" x="0" y="0" width="478" height="1005">
      <Rect x="0" y="0" width="478" height="1005" fill="url(#mg1G)"/></Mask>
      <SvgLinearGradient id="mg2G" gradientUnits="userSpaceOnUse" x1="230" y1="0" x2="370" y2="0"><Stop offset="0" stopColor="#000"/><Stop offset="0.7" stopColor="#fff" stopOpacity="1" /><Stop offset="1" stopColor="#fff"/></SvgLinearGradient>
      <Mask id="mg2" maskUnits="userSpaceOnUse" x="0" y="0" width="478" height="1005">
      <Rect x="0" y="0" width="478" height="1005" fill="url(#mg2G)"/></Mask>
      </Defs>
      <Rect x="0" y="0" width="478" height="1005" fill="url(#baseV)"/>
      <Rect x="0" y="0" width="478" height="1005" fill="url(#glowGreenTL)"/>
      <Rect x="0" y="0" width="478" height="1005" fill="url(#glowGreenMid)"/>
      <Rect x="0" y="0" width="478" height="1005" fill="url(#glowGreenBot)"/>
      <Rect x="0" y="0" width="478" height="1005" fill="url(#glowTealBot)"/>
      <Path d={PATHS.ribbon1} fill="url(#r1Cross)" opacity="0.95"/>
      <Path d={PATHS.topEdgeL} stroke="#9fe05a" strokeOpacity="0.12" strokeWidth="34" fill="none" clipPath="url(#clipR1)"/>
      <Path d={PATHS.topEdgeL} stroke="#9fe05a" strokeOpacity="0.14" strokeWidth="18" fill="none" clipPath="url(#clipR1)"/>
      <Path d={PATHS.topEdgeL} stroke="#9fe05a" strokeOpacity="0.18" strokeWidth="8" fill="none" clipPath="url(#clipR1)"/>
      <Path d={PATHS.lobe} fill="url(#lobeV)" opacity="0.95"/>
      <Path d={PATHS.blue1} fill="url(#b1Cross)"/>
      <Path d={PATHS.gold1} fill="url(#g1Cross)" mask="url(#mg1)"/>
      <Path d="M275 352 C300 322 330 292 362 268" stroke="#e0e890" strokeOpacity="0.22" strokeWidth="1.5" fill="none"/>
      <Path d={PATHS.topEdgeL} stroke="url(#greenRim)" strokeOpacity="0.1" strokeWidth="16" fill="none" strokeLinecap="round"/>
      <Path d={PATHS.topEdgeL} stroke="url(#greenRim)" strokeOpacity="0.18" strokeWidth="8" fill="none" strokeLinecap="round"/>
      <Path d={PATHS.topEdgeL} stroke="url(#greenRim)" strokeWidth="2" fill="none" strokeLinecap="round"/>
      <Path d={PATHS.topEdgeR} stroke="#e0a000" strokeOpacity="0.1" strokeWidth="18" fill="none" strokeLinecap="round"/>
      <Path d={PATHS.topEdgeR} stroke="#e0a000" strokeOpacity="0.22" strokeWidth="9" fill="none" strokeLinecap="round"/>
      <Path d={PATHS.topEdgeR} stroke="url(#goldRim1)" strokeWidth="2.6" fill="none" strokeLinecap="round"/>
      <Path d={PATHS.gold1Lower} stroke="#e8b020" strokeOpacity="0.8" strokeWidth="2.2" fill="none" strokeLinecap="round"/>
      <Path d={PATHS.lobeEdge} stroke="#70e060" strokeOpacity="0.15" strokeWidth="8" fill="none"/>
      <Path d={PATHS.lobeEdge} stroke="#7fe870" strokeOpacity="0.55" strokeWidth="1.4" fill="none"/>
      <Path d={PATHS.lobeInner} stroke="#5fe08a" strokeOpacity="0.35" strokeWidth="1.2" fill="none"/>
      <Path d={PATHS.neonA} stroke="url(#neonAG)" strokeOpacity="0.08" strokeWidth="30" fill="none" strokeLinecap="round"/>
      <Path d={PATHS.neonA} stroke="url(#neonAG)" strokeOpacity="0.14" strokeWidth="15" fill="none" strokeLinecap="round"/>
      <Path d={PATHS.neonA} stroke="url(#neonAG)" strokeOpacity="0.26" strokeWidth="7" fill="none" strokeLinecap="round"/>
      <Path d={PATHS.neonA} stroke="url(#neonAG)" strokeWidth="3.8" fill="none" strokeLinecap="round"/>
      <Path d={PATHS.neonA} stroke="#e8fff0" strokeOpacity="0.6" strokeWidth="1" fill="none" strokeLinecap="round"/>
      <Path d={PATHS.blue2} fill="url(#b2Cross)"/>
      <Path d={PATHS.blue2Rim} stroke="url(#b2RimG)" strokeOpacity="0.12" strokeWidth="14" fill="none" strokeLinecap="round"/>
      <Path d={PATHS.blue2Rim} stroke="url(#b2RimG)" strokeOpacity="0.22" strokeWidth="7" fill="none" strokeLinecap="round"/>
      <Path d={PATHS.blue2Rim} stroke="url(#b2RimG)" strokeWidth="2" fill="none" strokeLinecap="round"/>
      <Path d={PATHS.lobe2} fill="url(#lobe2V)"/>
      <Path d={PATHS.lobe2} fill="url(#g2Cross)" mask="url(#mg2)"/>
      <Path d={PATHS.gold2Upper} stroke="#e0a000" strokeOpacity="0.1" strokeWidth="16" fill="none" strokeLinecap="round"/>
      <Path d={PATHS.gold2Upper} stroke="#e0a000" strokeOpacity="0.18" strokeWidth="8" fill="none" strokeLinecap="round"/>
      <Path d={PATHS.gold2Upper} stroke="url(#goldRim2)" strokeWidth="2.2" fill="none" strokeLinecap="round"/>
      <Path d={PATHS.gold2Lower} stroke="#f5d040" strokeOpacity="0.9" strokeWidth="3" fill="none" strokeLinecap="round"/>
      <Path d={PATHS.neonB} stroke="url(#neonBG)" strokeOpacity="0.1" strokeWidth="28" fill="none" strokeLinecap="round"/>
      <Path d={PATHS.neonB} stroke="url(#neonBG)" strokeOpacity="0.2" strokeWidth="15" fill="none" strokeLinecap="round"/>
      <Path d={PATHS.neonB} stroke="url(#neonBG)" strokeOpacity="0.36" strokeWidth="8" fill="none" strokeLinecap="round"/>
      <Path d={PATHS.neonB} stroke="url(#neonBG)" strokeWidth="3.8" fill="none" strokeLinecap="round"/>
      <Path d={PATHS.neonB} stroke="#efffe6" strokeOpacity="0.6" strokeWidth="1" fill="none" strokeLinecap="round"/>
      <Path d={PATHS.ringBand} fill="url(#ringFill)" opacity="0.65"/>
      <Path d={PATHS.ringCore} stroke="url(#ringGlowG)" strokeOpacity="0.08" strokeWidth="44" fill="none" strokeLinecap="round"/>
      <Path d={PATHS.ringCore} stroke="url(#ringGlowG)" strokeOpacity="0.14" strokeWidth="26" fill="none" strokeLinecap="round"/>
      <Path d={PATHS.ringCore} stroke="url(#ringGlowG)" strokeOpacity="0.26" strokeWidth="13" fill="none" strokeLinecap="round"/>
      <Path d={PATHS.ringCore} stroke="url(#ringCoreG)" strokeWidth="2.6" fill="none" strokeLinecap="round"/>
      <Path d={PATHS.ringS} stroke="url(#ringCoreG)" strokeOpacity="0.6" strokeWidth="1.6" fill="none" strokeLinecap="round"/>
      <Rect x="0" y="660" width="140" height="130" fill="url(#flare)"/>
      </Svg>

      {/* Light dark layer so text stays readable */}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: `rgba(0,6,16,${dim})` }]} />

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#000f28",
  },
});


