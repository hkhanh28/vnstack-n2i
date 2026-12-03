import { useRef } from 'react'
import { useScrollPosition } from './visuals.js'
export default function Reveal({ children, className = '', as: Tag = 'div' }) {
  const ref = useRef(null)
  useScrollPosition(ref)
  return <Tag ref={ref} className={`scroll-reveal ${className}`.trim()}>{children}</Tag>
}
