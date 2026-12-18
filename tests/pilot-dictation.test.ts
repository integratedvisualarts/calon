import test from 'node:test';
import assert from 'node:assert/strict';
import {appendDictation,audioFormat,ASK_MAX_CHARS,DICTATION_MAX_BYTES,DICTATION_MAX_MS} from '../src/lib/pilot/dictation';
test('browser recordings use explicit supported formats',()=>{
 assert.deepEqual(audioFormat('audio/webm;codecs=opus'),{mime:'audio/webm',extension:'webm'});
 assert.deepEqual(audioFormat('audio/mp4;codecs=mp4a.40.2'),{mime:'audio/mp4',extension:'mp4'});
 assert.equal(audioFormat('Audio/OGG')?.extension,'ogg');
 for(const mime of [null,'text/html','application/json','audio/unknown','constructor','__proto__'])assert.equal(audioFormat(mime),null);
 assert.ok(DICTATION_MAX_BYTES<4_500_000);
 assert.equal(DICTATION_MAX_MS,60_000);
});
test('dictation preserves the existing draft and original language',()=>{
 assert.deepEqual(appendDictation('Make a poster:','  আগামীকাল অফার  '),{text:'Make a poster: আগামীকাল অফার',truncated:false});
 assert.deepEqual(appendDictation('','عيد مبارك'),{text:'عيد مبارك',truncated:false});
 assert.deepEqual(appendDictation('Draft ','Cynnig heddiw'),{text:'Draft Cynnig heddiw',truncated:false});
 assert.deepEqual(appendDictation('Keep this','  '),{text:'Keep this',truncated:false});
});
test('editor reports clipping without splitting an emoji',()=>{
 const a=appendDictation('a'.repeat(ASK_MAX_CHARS-2),'😀 hello');
 assert.equal(a.truncated,true);assert.ok(a.text.length<=ASK_MAX_CHARS);
 assert.ok(!/[\uD800-\uDBFF]$/.test(a.text));
 const b=appendDictation('a'.repeat(ASK_MAX_CHARS),'extra');
 assert.equal(b.text,'a'.repeat(ASK_MAX_CHARS));assert.equal(b.truncated,true);
});
