type R = Record<string, unknown>
const stamp = '2026-12-27T10:00:00+03:00'
let registered = false
let registeredClassId = 12
const taskState: Record<number, string> = {501:'pending',502:'completed',503:'pending'}
const homeworkState: Record<number, string> = {401:'pending',402:'pending',403:'completed',404:'pending'}
const school = {id:1,name:'Школа № 12',city:'Казань'}
const classes = [
{id:12,school_id:1,name:'9Д',grade:9,letter:'Д',academic_year_id:2026,academic_year_name:'2026/2027'},
{id:13,school_id:1,name:'9А',grade:9,letter:'А',academic_year_id:2026,academic_year_name:'2026/2027'},
{id:14,school_id:1,name:'8Д',grade:8,letter:'Д',academic_year_id:2026,academic_year_name:'2026/2027'}]
const hw = [
{id:401,subject:'Алгебра',assigned_date:'2026-12-25',due_date:'2026-12-28',description:'§ 18: решить № 412, 414 и повторить формулы сокращённого умножения.',status:'pending',updated_at:stamp},
{id:402,subject:'Физика',assigned_date:'2026-12-25',due_date:'2026-12-29',description:'Подготовиться к контрольной: давление, сила Архимеда, условия плавания тел.',status:'pending',updated_at:stamp},
{id:403,subject:'История',assigned_date:'2026-12-23',due_date:'2026-12-26',description:'Прочитать параграф о реформах XIX века.',status:'completed',updated_at:stamp},
{id:404,subject:'Русский язык',assigned_date:'2026-12-26',due_date:'2026-12-30',description:'Повторить причастные и деепричастные обороты. Подготовить 5 примеров.',status:'pending',updated_at:stamp}]
const grades = [
{id:301,subject:'Алгебра',value:'5',grade_date:'2026-12-25',assessment_type:'Самостоятельная работа',comment:'Квадратные уравнения'},
{id:302,subject:'Физика',value:'4',grade_date:'2026-12-24',assessment_type:'Ответ у доски',comment:null},
{id:303,subject:'Русский язык',value:'4',grade_date:'2026-12-23',assessment_type:'Контрольный диктант',comment:null},
{id:304,subject:'Информатика',value:'5',grade_date:'2026-12-22',assessment_type:'Практическая работа',comment:'Алгоритмы'}]
const tasks = [
{id:501,title:'Занятие с репетитором',description:null,due_date:'2026-12-28',due_time:'16:00',priority:2,source:'personal',created_at:stamp,updated_at:stamp,completed_at:null},
{id:502,title:'Сдать проект по информатике',description:null,due_date:'2026-12-27',due_time:'18:00',priority:1,source:'personal',created_at:stamp,updated_at:stamp,completed_at:stamp},
{id:503,title:'Подготовить сообщение по литературе',description:null,due_date:'2026-12-29',due_time:'19:00',priority:2,source:'personal',created_at:stamp,updated_at:stamp,completed_at:null}]
const subjects=['Математика','Русский язык','Физика','История','Информатика','Английский язык']
const times=[['08:30','09:15'],['09:25','10:10'],['10:20','11:05'],['11:25','12:10'],['12:20','13:05'],['13:15','14:00']]
function schedule(date:string):R {
 const weekday=new Date(date+'T12:00:00').getDay()
 if(date==='2026-12-31') return {date,day_type:'free-form',lessons:[],notice:'Занятия проходят в свободном формате. Домашние задания и личные задачи остаются доступны.'}
 if(date==='2027-01-01') return {date,day_type:'holiday',lessons:[],notice:'Новогодний праздничный день. Уроков нет.'}
 if(date>='2027-01-04'&&date<='2027-01-10') return {date,day_type:'quarter-break',lessons:[],notice:'Зимние каникулы. Уроков по расписанию нет.'}
 if(date==='2027-01-13') return {date,day_type:'school',lessons:[],notice:'Расписание на этот день ещё не опубликовано.'}
 if(weekday===0||weekday===6) return {date,day_type:'weekend',lessons:[],notice:'Сегодня выходной. Уроков по расписанию нет.'}
 if(date==='2026-12-29') return {date,day_type:'school',notice:'Сегодня контрольная работа по физике. Повтори основные формулы.',lessons:subjects.slice(0,5).map((subject,i)=>({id:700+i,lesson_date:date,weekday,lesson_number:i+1,subject,starts_at:times[i][0],ends_at:times[i][1],room:String(12+i),assessment_type:i===2?'Контрольная работа':null}))}
 if(date==='2026-12-30') {
  const changed=['Физкультура','Русский язык','Физика','ОБЖ','Информатика']
  return {date,day_type:'school',notice:'В расписании на сегодня две замены.',lessons:changed.map((subject,i)=>({id:720+i,lesson_date:date,weekday,lesson_number:i+1,subject,original_subject:i===0?'География':i===3?'История':null,status:i===0||i===3?'changed':'normal',starts_at:times[i][0],ends_at:times[i][1],room:String(12+i)}))}
 }
 const count=date==='2026-12-28'?6:5
 const items: Array<{id:number;lesson_date:string;weekday:number;lesson_number:number;subject:string;starts_at:string;ends_at:string;room:string;status?:string}> = subjects.slice(0,count).map((subject,i)=>({id:750+i,lesson_date:date,weekday,lesson_number:i+1,subject,starts_at:times[i][0],ends_at:times[i][1],room:String(12+i)}))
 if(date==='2027-01-12') items[3]={...items[3],status:'cancelled'}
 return {date,day_type:'school',notice:date==='2026-12-28'?'Обычное расписание на понедельник.':null,lessons:items}
}
const page=(items:unknown[])=>({items,limit:100,offset:0})
export async function mockApiRequest<T>(path:string,options:RequestInit={}):Promise<T> {
 await new Promise(resolve=>setTimeout(resolve,120))
 const method=options.method??'GET'
 const body=options.body?JSON.parse(String(options.body)) as R:{}
 const user={telegram_id:100000001,username:'demo_student',first_name:'Арсений',display_name:'Арсений',city:'Казань',timezone:'Europe/Moscow',notifications_enabled:true}
 if(path==='/api/v1/auth/telegram') return {access_token:'deylo-local-demo-token',expires_in:86400,user} as T
 if(path==='/api/v1/auth/session') return {authenticated:true,user} as T
 if(path==='/api/v1/auth/logout') return {success:true} as T
 if(path==='/api/v1/schools') return [school] as T
 if(path==='/api/v1/schools/1/classes') return classes as T
 if(path==='/api/v1/registration/status'){const selected=classes.find(x=>x.id===registeredClassId)??classes[0];return {registered,profile:registered?{school_id:1,school_name:school.name,class_id:selected.id,class_name:selected.name,grade:selected.grade,letter:selected.letter,academic_year_id:selected.academic_year_id,academic_year_name:selected.academic_year_name}:null} as T}
 if(path==='/api/v1/registration'&&method==='POST'){registered=true;const selected=classes.find(x=>x.id===Number(body.class_id))??classes[0];registeredClassId=selected.id;return {registered:true,profile:{school_id:1,school_name:school.name,class_id:selected.id,class_name:selected.name,grade:selected.grade,letter:selected.letter,academic_year_id:selected.academic_year_id,academic_year_name:selected.academic_year_name}} as T}
 if(path.startsWith('/api/v1/schedule?date=')) return schedule(decodeURIComponent(path.split('date=')[1])) as T
 if(path==='/api/v1/homework?limit=100&offset=0') return page(hw.map(x=>({...x,status:homeworkState[x.id]??x.status}))) as T
 const hm=path.match(/^\/api\/v1\/homework\/(\d+)\/status$/u)
 if(hm&&method==='PATCH'){const id=Number(hm[1]);homeworkState[id]=String(body.status);return {...hw.find(x=>x.id===id),status:homeworkState[id]} as T}
 if(path==='/api/v1/grades?limit=100&offset=0') return page(grades) as T
 if(path==='/api/v1/tasks?limit=100&offset=0') return page(tasks.map(x=>({...x,status:taskState[x.id]??'pending',completed_at:taskState[x.id]==='completed'?stamp:null}))) as T
 const tm=path.match(/^\/api\/v1\/tasks\/(\d+)$/u)
 if(tm&&method==='PATCH'){const id=Number(tm[1]);taskState[id]=String(body.status);return {...tasks.find(x=>x.id===id),status:taskState[id],completed_at:taskState[id]==='completed'?stamp:null} as T}
 if(path==='/api/v1/sync/status') return {items:[
 {entity_type:'profile',provider:'local-demo',status:'success',is_loading:false,retryable:false,last_synced_at:stamp,last_error:null,updated_at:stamp},
 {entity_type:'schedule',provider:'local-demo',status:'success',is_loading:false,retryable:true,last_synced_at:stamp,last_error:null,updated_at:stamp},
 {entity_type:'homework',provider:'local-demo',status:'running',is_loading:true,retryable:true,last_synced_at:null,last_error:null,updated_at:stamp},
 {entity_type:'grades',provider:'local-demo',status:'error',is_loading:false,retryable:true,last_synced_at:'2026-12-26T08:30:00+03:00',last_error:'Демо: источник оценок временно недоступен. Показаны последние сохранённые данные.',updated_at:stamp},
 {entity_type:'events',provider:null,status:'unavailable',is_loading:false,retryable:false,last_synced_at:null,last_error:'Источник школьных событий не подключён в демо.',updated_at:stamp},
 {entity_type:'weather',provider:null,status:'idle',is_loading:false,retryable:true,last_synced_at:null,last_error:null,updated_at:stamp}]} as T
 throw new Error('Локальная заглушка не знает маршрут: '+method+' '+path)
}
