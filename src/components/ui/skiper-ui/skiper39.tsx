"use client";

import { gsap } from "gsap";
import React, { useEffect, useRef } from "react";

interface CrowdCanvasProps {
  src: string;
  rows?: number;
  cols?: number;
  maxCrowd?: number;
  className?: string;
}

const CrowdCanvas = ({ src, rows = 15, cols = 7, maxCrowd = 28, className }: CrowdCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let isMounted = true;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const config = {
      src,
      rows,
      cols,
    };

    // UTILS
    const randomRange = (min: number, max: number) =>
      min + Math.random() * (max - min);
    const randomIndex = (array: any[]) => randomRange(0, array.length) | 0;
    const removeFromArray = (array: any[], i: number) => array.splice(i, 1)[0];
    const removeItemFromArray = (array: any[], item: any) =>
      removeFromArray(array, array.indexOf(item));
    const removeRandomFromArray = (array: any[]) =>
      removeFromArray(array, randomIndex(array));
    const getRandomFromArray = (array: any[]) => array[randomIndex(array) | 0];

    const stage = {
      width: 0,
      height: 0,
    };

    let currentScale = 1.0;

    // TWEEN FACTORIES
    const resetPeep = ({ stage, peep }: { stage: any; peep: any }) => {
      const direction = Math.random() > 0.5 ? 1 : -1;
      const renderWidth = peep.width * currentScale;
      const renderHeight = peep.height * currentScale;

      const isCompact = stage.height < 500;
      const isVeryCompact = stage.height < 260;
      const depthFactor = isVeryCompact ? 0.35 : (isCompact ? Math.max(0.4, stage.height / 220) : 1);
      const offsetY = isVeryCompact
        ? -Math.random() * 20 * depthFactor
        : (isCompact
          ? 15 - 55 * gsap.parseEase("power2.in")(Math.random())
          : 100 - 250 * gsap.parseEase("power2.in")(Math.random())) * depthFactor;

      const startY = isVeryCompact
        ? stage.height - renderHeight * 0.86 + offsetY
        : (isCompact
          ? stage.height - renderHeight * 0.85 + offsetY
          : stage.height - renderHeight + offsetY);

      let startX: number;
      let endX: number;

      if (direction === 1) {
        startX = -renderWidth;
        endX = stage.width;
        peep.scaleX = 1;
      } else {
        startX = stage.width + renderWidth;
        endX = 0;
        peep.scaleX = -1;
      }

      peep.x = startX;
      peep.y = startY;
      peep.anchorY = startY;

      return {
        startX,
        startY,
        endX,
      };
    };

    const normalWalk = ({ peep, props }: { peep: any; props: any }) => {
      const { startX, startY, endX } = props;
      const xDuration = 16;
      const yDuration = 0.35;

      const tl = gsap.timeline();
      tl.timeScale(randomRange(0.4, 0.85));
      tl.to(
        peep,
        {
          duration: xDuration,
          x: endX,
          ease: "none",
        },
        0,
      );
      tl.to(
        peep,
        {
          duration: yDuration,
          repeat: Math.floor(xDuration / yDuration),
          yoyo: true,
          y: startY - 10 * currentScale,
        },
        0,
      );

      return tl;
    };

    const walks = [normalWalk];

    // TYPES
    type Peep = {
      image: HTMLImageElement;
      rect: number[];
      width: number;
      height: number;
      drawArgs: any[];
      x: number;
      y: number;
      anchorY: number;
      scaleX: number;
      walk: any;
      setRect: (rect: number[]) => void;
      render: (ctx: CanvasRenderingContext2D) => void;
    };

    // FACTORY FUNCTIONS
    const createPeep = ({
      image,
      rect,
    }: {
      image: HTMLImageElement;
      rect: number[];
    }): Peep => {
      const peep: Peep = {
        image,
        rect: [],
        width: 0,
        height: 0,
        drawArgs: [],
        x: 0,
        y: 0,
        anchorY: 0,
        scaleX: 1,
        walk: null,
        setRect: (rect: number[]) => {
          peep.rect = rect;
          peep.width = rect[2];
          peep.height = rect[3];
          peep.drawArgs = [peep.image, ...rect, 0, 0, peep.width, peep.height];
        },
        render: (ctx: CanvasRenderingContext2D) => {
          ctx.save();
          ctx.translate(peep.x, peep.y);
          ctx.scale(peep.scaleX * currentScale, currentScale);
          ctx.drawImage(
            peep.image,
            peep.rect[0],
            peep.rect[1],
            peep.rect[2],
            peep.rect[3],
            0,
            0,
            peep.width,
            peep.height,
          );
          ctx.restore();
        },
      };

      peep.setRect(rect);
      return peep;
    };

    // MAIN
    const img = document.createElement("img");
    const allPeeps: Peep[] = [];
    const availablePeeps: Peep[] = [];
    const crowd: Peep[] = [];

    const createPeeps = () => {
      const { rows, cols } = config;
      const { naturalWidth: width, naturalHeight: height } = img;
      const total = rows * cols;
      const rectWidth = width / rows;
      const rectHeight = height / cols;

      for (let i = 0; i < total; i++) {
        allPeeps.push(
          createPeep({
            image: img,
            rect: [
              (i % rows) * rectWidth,
              ((i / rows) | 0) * rectHeight,
              rectWidth,
              rectHeight,
            ],
          }),
        );
      }
    };

    const addPeepToCrowd = () => {
      if (!isMounted || !availablePeeps.length) return null;
      const peep = removeRandomFromArray(availablePeeps);
      const walk = getRandomFromArray(walks)({
        peep,
        props: resetPeep({
          peep,
          stage,
        }),
      }).eventCallback("onComplete", () => {
        if (!isMounted) return;
        removePeepFromCrowd(peep);
        addPeepToCrowd();
      });

      peep.walk = walk;

      crowd.push(peep);
      crowd.sort((a, b) => a.anchorY - b.anchorY);

      return peep;
    };

    let isTickerActive = false;
    let isIntersecting = true;
    let isInitialized = false;
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const initCrowd = () => {
      const targetCount = Math.min(maxCrowd, availablePeeps.length);
      for (let i = 0; i < targetCount; i++) {
        const added = addPeepToCrowd();
        if (added && added.walk) {
          added.walk.progress(Math.random());
          if (prefersReducedMotion) {
            added.walk.pause();
          }
        }
      }
    };

    const removePeepFromCrowd = (peep: Peep) => {
      removeItemFromArray(crowd, peep);
      availablePeeps.push(peep);
    };

    const render = () => {
      if (!canvas || !isMounted || stage.width === 0 || stage.height === 0) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      ctx.save();
      ctx.scale(dpr, dpr);

      for (let i = 0; i < crowd.length; i++) {
        crowd[i].render(ctx);
      }

      ctx.restore();
    };

    const syncAnimationState = () => {
      if (!isMounted || !isInitialized) return;
      const shouldRun =
        !prefersReducedMotion &&
        !document.hidden &&
        isIntersecting &&
        stage.width > 0 &&
        stage.height > 0;

      if (shouldRun && !isTickerActive) {
        crowd.forEach((peep) => peep.walk?.resume());
        gsap.ticker.add(render);
        isTickerActive = true;
      } else if (!shouldRun) {
        if (isTickerActive) {
          gsap.ticker.remove(render);
          isTickerActive = false;
        }
        crowd.forEach((peep) => peep.walk?.pause());
      }
    };

    const resize = () => {
      if (!canvas || !isMounted) return;
      stage.width = canvas.clientWidth;
      stage.height = canvas.clientHeight;
      if (stage.width === 0 || stage.height === 0) {
        syncAnimationState();
        return;
      }

      currentScale = stage.height < 260
        ? Math.max(0.40, Math.min(0.55, (stage.height * 0.90) / 324))
        : Math.min(0.72, stage.height < 500
          ? (stage.height * 1.35) / 324
          : 1.0);

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = stage.width * dpr;
      canvas.height = stage.height * dpr;

      crowd.forEach((peep) => {
        if (peep.walk) peep.walk.kill();
      });

      crowd.length = 0;
      availablePeeps.length = 0;
      availablePeeps.push(...allPeeps);

      initCrowd();
      render();
      syncAnimationState();
    };

    const init = () => {
      if (!isMounted) return;
      createPeeps();
      isInitialized = true;
      resize();
    };

    img.onload = () => {
      if (!isMounted) return;
      init();
    };
    img.onerror = () => {
      if (img.src !== "https://skiper-ui.com/images/peeps/all-peeps.png") {
        img.src = "https://skiper-ui.com/images/peeps/all-peeps.png";
      }
    };
    img.src = config.src;

    const handleResize = () => resize();
    window.addEventListener("resize", handleResize);
    document.addEventListener("visibilitychange", syncAnimationState);

    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              isIntersecting = entries[0]?.isIntersecting ?? true;
              syncAnimationState();
            },
            { threshold: 0.01 },
          )
        : null;
    if (observer) observer.observe(canvas);

    return () => {
      isMounted = false;
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("visibilitychange", syncAnimationState);
      observer?.disconnect();
      if (isTickerActive) {
        gsap.ticker.remove(render);
        isTickerActive = false;
      }
      crowd.forEach((peep) => {
        if (peep.walk) peep.walk.kill();
      });
    };
  }, [src, rows, cols, maxCrowd]);

  return (
    <canvas ref={canvasRef} className={className || "absolute bottom-0 h-[90vh] w-full pointer-events-none"} />
  );
};

const Skiper39 = () => {
  return (
    <div className="relative h-full w-full bg-white text-black">
      <div className="top-22 absolute left-1/2 grid -translate-x-1/2 content-start justify-items-center gap-6 text-center text-black">
        <span className="relative max-w-[12ch] text-xs uppercase leading-tight opacity-40 after:absolute after:left-1/2 after:top-full after:h-16 after:w-px after:bg-gradient-to-b after:from-white after:to-black after:content-['']">
          Croud Canvas
        </span>
      </div>
      <div className="absolute bottom-0 h-full w-screen">
        <CrowdCanvas src="/images/peeps/all-peeps.png" rows={15} cols={7} />
      </div>
    </div>
  );
};

export { CrowdCanvas, Skiper39 };
