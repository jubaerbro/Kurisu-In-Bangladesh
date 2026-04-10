import { useEffect, useRef } from 'react'
import * as PIXI from 'pixi.js'
import { Live2DModel } from 'pixi-live2d-display/cubism4'

export default function Live2DModelView() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const app = new PIXI.Application({
      resizeTo: window,
      backgroundAlpha: 0,
    })

    if (!containerRef.current) return
    containerRef.current.appendChild(app.view as any)

    Live2DModel.from('/kei_basic_free_t02.2048/kei_basic_free_t02.model3.json')
      .then((model) => {
        model.scale.set(0.4)
        model.x = window.innerWidth / 2
        model.y = window.innerHeight * 0.8

        app.stage.addChild(model as any)

        (model as any).interactive = true
      })
  }, [])

  return <div ref={containerRef} />
}
