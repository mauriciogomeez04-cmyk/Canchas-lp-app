import './globals.css'
import {Shell} from '@/components/Shell'
export const metadata={title:'Cancha Tolosa',description:'Fútbol 5 y 7 en La Plata'}
export const viewport={width:'device-width',initialScale:1,viewportFit:'cover',themeColor:'#0b5d3b'}
export default function Layout({children}:{children:React.ReactNode}){return <html lang="es-AR"><body><Shell>{children}</Shell></body></html>}
