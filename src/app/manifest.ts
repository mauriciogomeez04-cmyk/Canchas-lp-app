import type {MetadataRoute} from 'next'
export default function manifest():MetadataRoute.Manifest{return{name:'Cancha Tolosa',short_name:'Cancha',start_url:'/',display:'standalone',background_color:'#f4f7f5',theme_color:'#0b5d3b',icons:[{src:'/icon.svg',sizes:'any',type:'image/svg+xml'}]}}
