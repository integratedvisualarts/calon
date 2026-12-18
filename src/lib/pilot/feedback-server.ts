import 'server-only';
import {supabase} from './server';
import {parseFeedback} from './feedback';
import type {Business} from './config';
import {displayOrder} from './config';
export async function approvedFeedback(b:Business,token:string){
 if(!displayOrder(b).includes('reputation'))return null;
 const [r]=await supabase<{data:unknown}[]>('/rest/v1/calon_feedback_reports?business_id=eq.'+b.id+'&select=data',token);
 return r?parseFeedback(r.data):null;
}
