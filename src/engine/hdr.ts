/// <reference types="@webgpu/types" />

// WebGL renders the complete SDR image, including the soft roll-off in
// emissionGLSL. Present it on an extended-range WebGPU canvas when possible.
// Both sides use display-encoded sRGB. Never apply a second gamma curve.
const highlights = /* wgsl */ `
  @group(0) @binding(0) var scene: texture_2d<f32>;

  @vertex fn vertex(@builtin(vertex_index) index: u32) -> @builtin(position) vec4f {
    let triangle = array(vec2f(-1., -1.), vec2f(3., -1.), vec2f(-1., 3.));
    return vec4f(triangle[index], 0., 1.);
  }

  @fragment fn fragment(@builtin(position) pos: vec4f) -> @location(0) vec4f {
    let rgb = textureLoad(scene, vec2i(pos.xy), 0).rgb;
    // Reserve headroom for the very brightest parts of the image. Most
    // of a star's disk, orbit lines and the night sky keep their SDR levels.
    let peak = max(rgb.r, max(rgb.g, rgb.b));
    let hot = clamp((peak - .80) * 5., 0., 1.);
    let luma = dot(rgb, vec3f(.2126, .7152, .0722));
    let gain = hot * hot * mix(.12, .46, smoothstep(.42, .94, luma));
    return vec4f(rgb * (1. + gain), 1.);
  }
`;

const preference = 'orbita.hdr';

export class HdrOutput {
  private media = window.matchMedia('(dynamic-range: high)');
  private session?: AbortController;
  private draw?: () => void;
  private disabled = false;

  constructor(private source: HTMLCanvasElement) {
    try {
      this.disabled = localStorage.getItem(preference) === 'off';
    } catch {
      // The standalone file can run without storage.
    }
    this.media.addEventListener('change', this.sync);
    source.addEventListener('webglcontextlost', this.onContextLost);
    source.addEventListener('webglcontextrestored', this.sync);
    this.sync();
  }

  // Show the control once output is working, or to let a user opt back in.
  get available() {
    return !!this.draw || (this.disabled && this.media.matches && !!navigator.gpu);
  }

  get enabled() {
    return !this.disabled;
  }

  set enabled(value: boolean) {
    this.disabled = !value;
    try {
      if (value) localStorage.removeItem(preference);
      else localStorage.setItem(preference, 'off');
    } catch {
      // The preference still applies during this session.
    }
    this.sync();
  }

  private onContextLost = () => this.stop();

  private sync = () => {
    this.stop();
    if (this.disabled || !this.media.matches || !navigator.gpu) return;
    const session = (this.session = new AbortController());
    void this.connect(session.signal).catch(() => this.stop(session.signal));
  };

  private async connect(signal: AbortSignal) {
    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter || adapter.info?.isFallbackAdapter || signal.aborted) return;
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgpu');
    if (!context?.getConfiguration) return;
    const device = await adapter.requestDevice();
    if (signal.aborted) return device.destroy();
    let input: GPUTexture | undefined;
    let binding: GPUBindGroup;
    signal.addEventListener('abort', () => {
      canvas.remove();
      input?.destroy();
      context.unconfigure();
      device.destroy();
    });
    device.onuncapturederror = () => this.stop(signal);
    void device.lost.then(() => this.stop(signal));
    context.configure({
      device,
      format: 'rgba16float',
      colorSpace: 'srgb',
      toneMapping: { mode: 'extended' },
    });
    if (context.getConfiguration()?.toneMapping?.mode !== 'extended') return this.stop(signal);
    const module = device.createShaderModule({ code: highlights });
    const pipeline = await device.createRenderPipelineAsync({
      layout: 'auto',
      vertex: { module, entryPoint: 'vertex' },
      fragment: { module, entryPoint: 'fragment', targets: [{ format: 'rgba16float' }] },
    });
    if (signal.aborted) return;
    canvas.className = 'hdr-output';
    canvas.setAttribute('aria-hidden', 'true');
    this.draw = () => {
      const { width, height } = this.source;
      if (!width || !height) return;
      if (!input || canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        input?.destroy();
        input = device.createTexture({
          size: [width, height],
          format: 'rgba8unorm',
          usage:
            GPUTextureUsage.COPY_DST | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT,
        });
        binding = device.createBindGroup({
          layout: pipeline.getBindGroupLayout(0),
          entries: [{ binding: 0, resource: input.createView() }],
        });
      }
      // Copy in the same frame as WebGL rendering, before its drawing
      // buffer is discarded. No CPU readback or second scene render.
      device.queue.copyExternalImageToTexture(
        { source: this.source },
        { texture: input, premultipliedAlpha: true },
        [width, height],
      );
      const commands = device.createCommandEncoder();
      const pass = commands.beginRenderPass({
        colorAttachments: [
          { view: context.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store' },
        ],
      });
      pass.setPipeline(pipeline);
      pass.setBindGroup(0, binding);
      pass.draw(3);
      pass.end();
      device.queue.submit([commands.finish()]);
      // New star visits can insert their labels directly after the WebGL
      // canvas. Keep the presentation layer beneath those labels.
      if (this.source.nextSibling !== canvas) this.source.after(canvas);
    };
  }

  present() {
    try {
      this.draw?.();
    } catch {
      // A cross-context copy can fail even after successful configuration.
      this.stop();
    }
  }

  private stop(signal?: AbortSignal) {
    if (signal?.aborted) return;
    this.draw = undefined;
    this.session?.abort();
    this.session = undefined;
  }

  dispose() {
    this.source.removeEventListener('webglcontextlost', this.onContextLost);
    this.source.removeEventListener('webglcontextrestored', this.sync);
    this.media.removeEventListener('change', this.sync);
    this.stop();
  }
}
