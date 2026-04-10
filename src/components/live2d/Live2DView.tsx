import { useEffect, useRef } from "react"
import { registerMouthSetter } from "../../services/live2dController"

type Props = {
  modelUrl: string
  width?: number
  height?: number
}

export default function Live2DView({ modelUrl, width = 420, height = 640 }: Props) {
  const hostRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let app: any = null
    let model: any = null
    let cancelled = false
    let mouthValue = 0

    async function start() {
      const host = hostRef.current
      if (!host) return

      const PIXI = (window as any).PIXI
      if (!PIXI) {
        console.error("❌ window.PIXI not found. pixi must be loaded.")
        return
      }

      const Live2DModel = PIXI?.live2d?.Live2DModel
      if (!Live2DModel) {
        console.error("❌ Live2DModel not found. cubism4.min.js not attached.")
        console.log("window.PIXI =", PIXI)
        console.log("window.PIXI.live2d =", PIXI.live2d)
        return
      }

      try {
        app = new PIXI.Application({
          width,
          height,
          backgroundAlpha: 0,
          antialias: true,
        })

        host.innerHTML = ""
        const canvas = app.view || app.canvas
        host.appendChild(canvas)

        model = await Live2DModel.from(modelUrl)
        if (cancelled) return

        model.anchor?.set?.(0.5, 0.5)
        model.x = width / 2
        model.y = height * 0.45
        model.scale?.set?.(0.5)

        app.stage.addChild(model)

        registerMouthSetter((v: number) => {
          mouthValue = Math.max(0, Math.min(1, v))
        })

        const setMouth = () => {
          const core = model?.internalModel?.coreModel
          if (!core) return

          try {
            core.setParameterValueById("ParamMouthOpenY", mouthValue)
          } catch {}

          try {
            core.setParameterValueById("ParamMouthForm", (mouthValue - 0.5) * 0.15)
          } catch {}
        }

        if (app?.ticker?.add) {
          app.ticker.add(setMouth)
        } else {
          const fallback = () => {
            if (cancelled) return
            setMouth()
            requestAnimationFrame(fallback)
          }
          requestAnimationFrame(fallback)
        }
      } catch (err) {
        console.error("❌ Live2D init/load failed:", err)
      }
    }

    start()

    return () => {
      cancelled = true
      try {
        registerMouthSetter(() => {})
      } catch {}

      try {
        if (model?.destroy) model.destroy()
      } catch {}

      try {
        if (app?.destroy) app.destroy(true, { children: true, texture: true, baseTexture: true })
      } catch {}
    }
  }, [modelUrl, width, height])

  return (
    <div
      ref={hostRef}
      style={{
        width,
        height,
        position: "absolute",
        left: "50%",
        bottom: "0",
        transform: "translateX(-50%)",
        zIndex: 1,
        pointerEvents: "none",
      }}
    />
  )
}
