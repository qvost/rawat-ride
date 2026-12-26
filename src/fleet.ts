// Overall metres, including mirrors, tyres, riders and roof loads. The road and
// renderer share this list so the collision envelope follows the chosen model.
export const fleet = [
  {id:'meter', name:'Kathmandu meter taxi', kind:'taxi', width:1.82, length:3.56, height:1.68},
  {id:'electric', name:'Airport electric cab', kind:'taxi', width:1.96, length:4.13, height:1.76},
  {id:'hatch', name:'Patan hatchback', kind:'taxi', width:1.78, length:3.41, height:1.48},
  {id:'saloon', name:'Lazimpat saloon', kind:'taxi', width:1.93, length:4.58, height:1.45},
  {id:'rally', name:'Nagarkot hill rally', kind:'taxi', width:1.94, length:4.22, height:1.52},
  {id:'jeep', name:'Mustang trail jeep', kind:'taxi', width:2.04, length:3.94, height:2.01},
  {id:'trek', name:'Annapurna trekking 4x4', kind:'taxi', width:2.12, length:4.85, height:2.32},
  {id:'scooter', name:'Ason scooter', kind:'taxi', width:.88, length:1.88, height:1.73},
  {id:'courier', name:'Momo delivery bike', kind:'taxi', width:.94, length:2.19, height:1.85},
  {id:'bullet', name:'Pokhara touring bike', kind:'taxi', width:.98, length:2.31, height:1.91},

  {id:'safa', name:'Safa Tempo', kind:'van', width:1.71, length:3.68, height:2.13},
  {id:'auto', name:'Terai auto rickshaw', kind:'van', width:1.52, length:2.78, height:1.87},
  {id:'micro', name:'Ratna Park microbus', kind:'van', width:2.03, length:4.77, height:2.19},
  {id:'tour', name:'Thamel trek shuttle', kind:'van', width:2.16, length:5.34, height:2.67},
  {id:'parcel', name:'Bhaktapur parcel van', kind:'van', width:1.89, length:4.09, height:2.14},
  {id:'medic', name:'Valley ambulance', kind:'van', width:2.08, length:4.95, height:2.52},
  {id:'fruit', name:'Kalimati produce pickup', kind:'van', width:1.96, length:4.33, height:2.11},
  {id:'dairy', name:'Kirtipur milk run', kind:'van', width:1.83, length:3.79, height:1.97},
  {id:'gas', name:'Lalitpur gas delivery', kind:'van', width:2.04, length:4.69, height:2.32},
  {id:'utility', name:'Bagmati line crew', kind:'van', width:2.13, length:5.01, height:2.39},

  {id:'green', name:'Ring Road city bus', kind:'bus', width:2.55, length:8.79, height:3.11},
  {id:'school', name:'Valley school bus', kind:'bus', width:2.38, length:6.73, height:2.85},
  {id:'deluxe', name:'Pokhara deluxe coach', kind:'bus', width:2.60, length:8.72, height:3.46},
  {id:'local', name:'Banepa local bus', kind:'bus', width:2.47, length:6.98, height:3.42},
  {id:'hills', name:'Dhulikhel hill bus', kind:'bus', width:2.44, length:7.39, height:3.56},
  {id:'freight', name:'Prithvi highway express', kind:'bus', width:2.59, length:8.44, height:3.75},
  {id:'tipper', name:'Melamchi tipper', kind:'bus', width:2.54, length:7.38, height:3.03},
  {id:'tanker', name:'Bagmati water tanker', kind:'bus', width:2.52, length:7.85, height:3.15},
  {id:'brick', name:'Bhaktapur brick truck', kind:'bus', width:2.42, length:6.56, height:2.86},
  {id:'cold', name:'Ilam tea carrier', kind:'bus', width:2.56, length:8.04, height:3.59},
] as const

export type VehicleSpec = typeof fleet[number]
