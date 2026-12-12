const listings = [
[97534843,1,"Av. de Torcuato Fernández Miranda, 2","El Bibio – Les Mestes",795,2,60,"Long-term"],
[113271449,0,"Calle Covadonga, 5","Salesas – Foncalada – Campoamor",900,2,75,"Lift"],
["ascensor-amueblado-television/190970216",1,"Calle Leopoldo Alas Clarin","La Arena",950,3,89,"Lift"],
[113099592,0,"Calle Río Sella","Ventanielles",850,3,55,"Ground floor"],
[113287954,1,"El Llano – Pryca","",700,2,65,"Lift"],
["calefaccion-parking-trastero-ascensor-amueblado/191367008",0,"Calle Tineo","Las Campas",850,3,87,"Older listing"],
["calefaccion-trastero-ascensor-amueblado-television/190444627",1,"Pumarín","",900,3,75,""],
[89729607,0,"Urbanización La Vallina, 16","San Claudio – Trubia – Las Caldas",1000,3,85,"Parking included"],
[113291470,1,"Calle Electra","El Llano – Pryca",950,3,90,"Furnished"],
[100785636,0,"Salesas – Foncalada – Campoamor","Centro",950,3,96,"Parking included"],
["calefaccion-ascensor-no-amueblado/190477039",1,"Calle de Rosalía de Castro, 5","El Natahoyo",995,3,103,"Balcony"],
[102286028,1,"Calle Poeta Alfonso Camín","El Llano",1000,3,90,"Lift"],
[90623785,0,"Calle José Ramón Zaragoza","Masip",650,2,93,"MIR students 2027–28",true],
[106518021,1,"Calle Leoncio Suárez","El Llano",750,2,70,"Students · Jan–Jun",true],
[104691471,0,"La Ería","Buenavista",750,2,75,"Healthcare workers · 2027–28",true]
].map(([id,c,title,zone,price,rooms,area,tag,limited])=>({
url:typeof id==='number'?'https://www.idealista.com/inmueble/'+id+'/':'https://www.fotocasa.es/es/alquiler/vivienda/'+(c?'gijon':'oviedo')+'/'+id+'/d',
c,title,zone,price,rooms,area,tag,limited,seen:'2026-12-12'}))
const portalImages={
 "https://www.idealista.com/inmueble/113099592/": [
  "https://img4.idealista.com/blur/WEB_DETAIL_TOP-L-L/0/id.pro.es.image.master/db/cf/f8/1493189273.jpg"
 ],
 "https://www.fotocasa.es/es/alquiler/vivienda/gijon/ascensor-amueblado-television/190970216/d": [
  "https://static.fotocasa.es/images/ads/3e4791d6-3ef7-4f54-8cc9-061307355630?rule=web_948x542_ar",
  "https://static.fotocasa.es/images/ads/03d9067a-33f6-4dbc-b11f-1ff7dac3e6f1?rule=web_482x269_ar",
  "https://static.fotocasa.es/images/ads/64d702ef-4f16-4adb-b218-ef44a1c0cb42?rule=web_482x269_ar",
  "https://static.fotocasa.es/images/ads/c6a1e640-bb48-46cc-94ad-bfa0fc7b1a01?rule=web_482x269_ar"
 ],
 "https://www.fotocasa.es/es/alquiler/vivienda/oviedo/calefaccion-parking-trastero-ascensor-amueblado/191367008/d": [
  "https://static.fotocasa.es/images/ads/9a147685-f4f1-402c-b4dc-001f7c59c51d?rule=web_948x542_ar",
  "https://static.fotocasa.es/images/ads/f264ba9b-6995-4a52-9134-fda69d78b6aa?rule=web_482x269_ar",
  "https://static.fotocasa.es/images/ads/7389df36-4477-4297-9449-f912a0c37b41?rule=web_482x269_ar",
  "https://static.fotocasa.es/images/ads/68e4d6b8-6a2c-42a2-9ecd-796cd9442193?rule=web_482x269_ar"
 ],
 "https://www.idealista.com/inmueble/100785636/": [
  "https://img4.idealista.com/blur/WEB_DETAIL_TOP-L-L/0/id.pro.es.image.master/ee/f1/1f/1098797517.jpg"
 ],
 "https://www.fotocasa.es/es/alquiler/vivienda/gijon/calefaccion-ascensor-no-amueblado/190477039/d": [
  "https://static.fotocasa.es/images/ads/ebb49779-10c0-49af-9ee3-37df8d056d88?rule=web_948x542_ar",
  "https://static.fotocasa.es/images/ads/997383bb-b17f-40cb-a442-af8d4ff68f6f?rule=web_482x269_ar",
  "https://static.fotocasa.es/images/ads/6e4d38a4-cc9e-4131-8f72-c2a9bd671790?rule=web_482x269_ar",
  "https://static.fotocasa.es/images/ads/33de86f5-4e38-4b5c-8487-e83c726aebc6?rule=web_482x269_ar"
 ],
 "https://www.idealista.com/inmueble/102286028/": [
  "https://img4.idealista.com/blur/WEB_DETAIL_TOP-L-L/0/id.pro.es.image.master/64/e9/33/1417661011.jpg"
 ]
}
