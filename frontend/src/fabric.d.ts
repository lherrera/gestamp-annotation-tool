declare module 'fabric' {
  namespace fabric {
    class Canvas {
      constructor(element: HTMLCanvasElement | string, options?: any);
      add(...objects: any[]): Canvas;
      remove(...objects: any[]): Canvas;
      clear(): Canvas;
      dispose(): void;
      renderAll(): Canvas;
      getPointer(e: Event): { x: number; y: number };
      getZoom(): number;
      setZoom(value: number): Canvas;
      setViewportTransform(vpt: number[]): void;
      setBackgroundImage(image: any, callback: () => void): Canvas;
      on(event: string, handler: (e: any) => void): Canvas;
      off(event: string, handler: (e: any) => void): Canvas;
      selection: boolean;
      defaultCursor: string;
      backgroundImage: any;
      width?: number;
      height?: number;
    }

    class Rect {
      constructor(options?: any);
      set(options: any): Rect;
      left?: number;
      top?: number;
      width?: number;
      height?: number;
    }

    class Circle {
      constructor(options?: any);
    }

    class Polygon {
      constructor(points: Array<{ x: number; y: number }>, options?: any);
    }

    class Polyline {
      constructor(points: Array<{ x: number; y: number }>, options?: any);
    }

    class Text {
      constructor(text: string, options?: any);
    }

    class Image {
      static fromURL(url: string, callback: (img: Image) => void, imgOptions?: any): void;
      set(options: any): Image;
      width?: number;
      height?: number;
      scaleX?: number;
      scaleY?: number;
    }

    interface IEvent {
      e: Event;
    }
  }
  export { fabric };
}
