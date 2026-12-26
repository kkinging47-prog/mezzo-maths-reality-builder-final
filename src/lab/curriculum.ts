import { labs, c, result, fmt, fn, rolls, transform, normalize, shapeNames, shapeStats, type Lab, type Values } from './model';
export type Grade=1|2|3|4|5|6|7|8|9|10|11|12;
export const grades=Array.from({length:12},(_,i)=>(i+1) as Grade);
export const gradeName=(g:Grade)=>g<=6?'Grade '+g:g<=9?'JHS '+(g-6):'SHS '+(g-9);
export const gradeBand=(g:Grade)=>g<=3?'Lower primary':g<=6?'Upper primary':g<=9?'Junior high':'Senior high';
export type Lesson=Lab&{lessonId:string;grade:Grade;strand:string;objective:string};
const base=(id:Lab['id'])=>labs.find(l=>l.id===id)!;
const q=(prompt:string,answer:number,explain:string,unit?:string)=>({prompt,answer:Number(answer.toFixed(4)),explain,unit});
const make=(grade:Grade,slug:string,strand:string,title:string,template:Lab,objective:string,patch:Partial<Lab>={}):Lesson=>({...template,...patch,title,level:gradeName(grade),grade,strand,objective,lessonId:'g'+grade+'-'+slug});
const arithmetic=(max:number,kind:'count'|'add'|'subtract'|'multiply'|'divide'):Lab=>{
 const controls=kind==='count'?[c('Blue objects',1,max,5),c('Orange objects',0,0,0)]:kind==='multiply'||kind==='divide'?[c('Objects per group',1,max,3),c('Number of groups',1,max,4)]:[c('Blue objects',1,max,5),c(kind==='subtract'?'Objects to remove':'Orange objects',0,max,2)];
 return {id:kind==='multiply'||kind==='divide'?'groups':'counting',title:'Number',level:'Primary',summary:'Move the sliders to represent quantities with coloured counters.',guide:'Change one quantity and count the counters. Compare the two totals.',controls,results:([a,b])=>result(['Blue / group size',a],['Orange / groups',b],['Result',kind==='count'?a:kind==='add'?a+b:kind==='subtract'?a-b:kind==='multiply'?a*b:a*b/b]),question:([a,b])=>kind==='count'?q('How many blue counters?',a,'Count each blue counter once.'):kind==='add'?q('How many counters altogether?',a+b,a+' + '+b+' = '+(a+b)):kind==='subtract'?q('What is blue minus orange?',a-b,a+' − '+b+' = '+(a-b)):kind==='multiply'?q('How many objects in '+b+' groups of '+a+'?',a*b,a+' × '+b+' = '+a*b):q('Share '+a*b+' objects equally among '+b+' groups. How many per group?',a,a*b+' ÷ '+b+' = '+a)}
};
const measure:Lab={id:'measurement',title:'Measure length',level:'Primary',summary:'Read the distance between two marks on a centimetre ruler.',guide:'Move the start and length sliders. The difference between the end and start marks is the length.',controls:[c('Start mark (cm)',0,5,2),c('Length (cm)',1,10,6)],results:([s,l])=>result(['Start (cm)',s],['End (cm)',s+l],['Length (cm)',l]),question:([s,l])=>q('The object starts at '+s+' cm and ends at '+(s+l)+' cm. What is its length?',l,(s+l)+' − '+s+' = '+l,'cm')};
const rectangle:Lab={id:'area',title:'Rectangle',level:'Primary',summary:'Count square units inside a rectangle. Compare its area and boundary.',guide:'Change width and length. Compare area (inside) and perimeter (around).',controls:[c('Length',1,12,5),c('Width',1,10,3)],results:([a,b])=>result(['Area (square units)',a*b],['Perimeter (units)',2*(a+b)]),question:([a,b])=>q('What is the area?',a*b,a+' × '+b+' = '+a*b,'square units'),mission:'smart-car-parking-system'};
const data:Lab={id:'data',title:'Data',level:'Primary',summary:'Compare the counts of three items on a bar chart.',guide:'Change each count. Compare the tallest and shortest bar.',controls:[c('Mangoes',1,12,5),c('Oranges',1,12,7),c('Bananas',1,12,3)],results:([a,b,c])=>result(['Total',a+b+c],['Range',Math.max(a,b,c)-Math.min(a,b,c)],['Mean', (a+b+c)/3]),question:([a,b,c])=>q('How many fruits altogether?',a+b+c,a+' + '+b+' + '+c+' = '+(a+b+c))};
const seq:Lab={id:'sequence',title:'Number pattern',level:'Primary',summary:'Observe an arithmetic sequence by changing its first term and common difference.',guide:'Compare two patterns with the same starting number but different steps.',controls:[c('First term',1,8,2),c('Step',1,6,3)],results:([a,d])=>result(['First five terms',Array.from({length:5},(_,i)=>a+i*d).join(', ')],['6th term',a+5*d],['Sum of first 5',5*a+10*d]),question:([a,d])=>q('What is the sixth term?',a+5*d,a+' + 5 × '+d+' = '+(a+5*d))};
const finance:Lab={id:'finance',title:'Market mathematics',level:'Primary',summary:'Explore a Ghanaian market purchase using cedis.',guide:'Change the price per item and the quantity. Compare the total cost.',controls:[c('Price per item (GH¢)',1,20,5),c('Quantity',1,10,3)],results:([p,n])=>result(['Total cost (GH¢)',p*n]),question:([p,n])=>q('What is the total cost?',p*n,p+' × '+n+' = '+p*n,'GH¢')};
const angle:Lab={id:'angle',title:'Angles',level:'Primary',summary:'Turn a ray and read its angle against a horizontal baseline.',guide:'Move the angle from acute to right to obtuse. Compare the remaining angle on a straight line.',controls:[c('Angle (degrees)',0,180,45)],results:([a])=>result(['Angle',a+'°'],['Supplement',180-a+'°'],['Type',a===0?'Zero':a===90?'Right':a===180?'Straight':a<90?'Acute':'Obtuse']),question:([a])=>q('What angle completes a straight line?',180-a,'180 − '+a+' = '+(180-a),'°')};
const circle:Lab={id:'circle',title:'Circle',level:'Upper primary',summary:'Explore radius, diameter and circumference.',guide:'Double the radius and compare diameter, circumference and area.',controls:[c('Radius (cm)',1,10,4)],results:([r])=>result(['Diameter (cm)',2*r],['Circumference (cm)',2*Math.PI*r],['Area (cm²)',Math.PI*r*r]),question:([r])=>q('What is the diameter?',2*r,'2 × '+r+' = '+2*r,'cm')};
const fraction=(max:number)=>({...base('fractions'),controls:[c('Equal parts',2,max,Math.min(4,max)),c('Shaded parts',0,max,1)]});
const geometry=base('geometry'),frac=base('fractions'),vectors=base('vectors'),trans=base('transformations'),mens=base('mensuration'),trig=base('trigonometry'),alg=base('algebra'),prob=base('probability'),func=base('functions'),model=base('modelling');
const perim={...rectangle,question:([a,b]:Values)=>q('What is the perimeter?',2*(a+b),'2 × ('+a+' + '+b+') = '+2*(a+b),'units')};
const diameter={...circle,question:([r]:Values)=>q('What is circumference ÷ π?',2*r,'C = 2πr; C/π = '+2*r,'cm')};
export const lessons:Lesson[]=[
make(1,'count','Number','Count classroom objects',arithmetic(10,'count'),'Count objects one by one.'),
make(1,'join','Number','Join two groups',arithmetic(5,'add'),'Represent addition within ten.'),
make(1,'shapes','Geometry & measurement','Find solid shapes',geometry,'Recognise common solid shapes.',{controls:[c('Solid',0,4,0,shapeNames),c('Size',1,3,2)],question:([s])=>q('How many flat faces?',shapeStats[s][0],'Look for the flat surfaces on the '+shapeNames[s]+'.')}),
make(1,'length','Geometry & measurement','Compare lengths',measure,'Read length in centimetres.',{controls:[c('Start mark (cm)',0,0,0),c('Length (cm)',1,10,4)]}),
make(1,'data','Data','Count fruit in a chart',data,'Count and compare small groups.',{controls:[c('Mangoes',1,5,3),c('Oranges',1,5,4),c('Bananas',1,5,2)],question:([a,b,c])=>q('How many mangoes?',a,'Read the first bar.')}),
make(2,'addition','Number','Add classroom counters',arithmetic(10,'add'),'Add using objects.'),
make(2,'difference','Number','Find the difference',arithmetic(10,'subtract'),'Compare two quantities.',{question:([a,b])=>q('How many more are in the larger group?',Math.abs(a-b),'Subtract the smaller count from the larger.'),results:([a,b])=>result(['Difference',Math.abs(a-b)])}),
make(2,'halves','Number','Equal parts of a whole',fraction(4),'Identify shaded equal parts.',{controls:[c('Equal parts',2,4,2),c('Shaded parts',0,4,1)]}),
make(2,'pattern','Algebra','Skip-counting patterns',seq,'Continue an additive pattern.',{controls:[c('First term',1,5,2),c('Step',1,3,2)]}),
make(2,'ruler','Geometry & measurement','Read a ruler',measure,'Measure from a nonzero mark.'),
make(3,'arrays','Number','Multiplication groups',arithmetic(6,'multiply'),'Use equal groups to multiply.'),
make(3,'sharing','Number','Share equally',arithmetic(6,'divide'),'Interpret division as sharing.'),
make(3,'fraction','Number','Parts of a whole',fraction(8),'Identify equal fractional parts.'),
make(3,'area','Geometry & measurement','Count square units',rectangle,'Find rectangular area.',{controls:[c('Length',1,6,4),c('Width',1,6,3)]}),
make(3,'chart','Data','Read market bar charts',data,'Read and compare counts.'),
make(4,'perimeter','Geometry & measurement','Fence the garden',perim,'Calculate the boundary length.'),
make(4,'money','Number','School market purchases',finance,'Multiply quantity by unit price.'),
make(4,'equiv','Number','Equivalent fractions',frac,'Make equivalent fractions.',{question:([d,n])=>q('Double the denominator. What is the new numerator?',2*n,n+'/'+d+' = '+2*n+'/'+2*d)}),
make(4,'pattern','Algebra','Find the missing term',seq,'Use a constant step to extend patterns.'),
make(4,'angles','Geometry & measurement','Recognise angles',angle,'Compare acute, right and obtuse angles.',{question:([a])=>q('How many degrees does this ray turn?',a,'Read the protractor scale.')}),
make(5,'area','Geometry & measurement','Design a school playground',rectangle,'Use length and width to find area.'),
make(5,'percent','Number','Fractions to percentages',frac,'Convert fractions to percentages.',{controls:[c('Equal parts',2,10,10),c('Shaded parts',0,10,3)],question:([d,n])=>q('What percentage is shaded (nearest whole percent)?',Math.round(100*n/d),n+' ÷ '+d+' × 100, rounded to the nearest whole percent.','%')}),
make(5,'range','Data','Compare fruit counts',data,'Find the range of grouped values.',{question:([a,b,c])=>q('What is the difference between highest and lowest counts?',Math.max(a,b,c)-Math.min(a,b,c),'Highest minus lowest.')}),
make(5,'angles','Geometry & measurement','Angles on a straight line',angle,'Calculate supplementary angles.'),
make(5,'ratio','Number','Ratio and unit cost',finance,'Calculate total from a unit rate.'),
make(6,'circle','Geometry & measurement','Radius and diameter',circle,'Relate radius and diameter.'),
make(6,'mean','Data','Average of three counts',data,'Find an arithmetic mean.',{question:([a,b,c])=>q('Find the mean to the nearest whole number.',Math.round((a+b+c)/3),'('+a+' + '+b+' + '+c+') ÷ 3, rounded.')}),
make(6,'linear','Algebra','A balance of unknowns',alg,'Subtract known quantities to isolate an unknown multiple.'),
make(6,'capacity','Geometry & measurement','Explore container capacity',mens,'Compare dimensions and fill levels.',{question:([r,h,w])=>q('How much of the container is empty, as a percentage?',100-w,'100 − '+w+' = '+(100-w),'%')}),
make(6,'chance','Data','Roll a die',prob,'Compare frequencies with theoretical chance.'),
make(7,'equations','Algebra','Balance linear equations',alg,'Solve equations ax + b = c.',{question:([a,b,c])=>q('What is x to the nearest hundredth?',Number(((c-b)/a).toFixed(2)), 'x = ('+c+' − '+b+') ÷ '+a)}),
make(7,'translation','Geometry & measurement','Translate a triangle',trans,'Identify a translated coordinate.',{controls:[c('Transformation',0,0,0,trans.controls[0].options),c('Translation units',1,3,2)]}),
make(7,'ratio','Number','Speed and unit rates',model,'Relate distance, speed and time.'),
make(7,'circle','Geometry & measurement','Measure circumference',diameter,'Relate circumference and radius.'),
make(7,'chance','Data','Experimental probability',prob,'Compare observed count and expected chance.'),
make(8,'volume','Geometry & measurement','Cylinder volume',mens,'Apply πr²h.'),
make(8,'reflection','Geometry & measurement','Reflect and rotate',trans,'Find a transformed coordinate.',{controls:[c('Transformation',1,2,1,trans.controls[0].options),c('Amount',1,1,1)]}),
make(8,'pythagoras','Geometry & measurement','Pythagoras and the bridge',trig,'Relate squared side lengths.'),
make(8,'graphs','Algebra','Straight-line functions',func,'Evaluate a linear function.',{controls:[c('Function',0,0,0,func.controls[0].options),...func.controls.slice(1)]}),
make(8,'statistics','Data','Compare experimental frequencies',prob,'Use relative frequency.',{question:([n,f,s])=>q('Observed percentage (nearest whole percent)?',Math.round(rolls(n,s)[f-1]*100/n),'Frequency ÷ number of rolls × 100.','%')}),
make(9,'vectors','Geometry & measurement','Add two displacement vectors',vectors,'Interpret vector components.'),
make(9,'scale','Geometry & measurement','Enlarge a triangular plan',trans,'Compare an area scale factor.',{controls:[c('Transformation',3,3,3,trans.controls[0].options),c('Scale factor',1,3,2)],question:([m,k])=>q('By what factor does the area increase?',k*k,'Area scale factor is '+k+'² = '+k*k)}),
make(9,'trig','Geometry & measurement','Angle of elevation',trig,'Use opposite and adjacent lengths.',{question:([a,b])=>q('Find the angle to the nearest degree.',Math.round(Math.atan2(b,a)*180/Math.PI),'θ = arctan('+b+'/'+a+').','°')}),
make(9,'quadratic','Algebra','Explore quadratic graphs',func,'Evaluate quadratic functions.',{controls:[c('Function',1,1,1,func.controls[0].options),...func.controls.slice(1)]}),
make(9,'surface','Geometry & measurement','Surface area of a cylinder',mens,'Calculate closed cylinder surface area.',{question:([r,h])=>q('Find total surface area ÷ π.',2*r*(r+h),'2r(r+h) = '+2*r*(r+h),'cm²')}),
make(10,'sequence','Algebra','Arithmetic sequences',seq,'Find a general term and extend a progression.',{question:([a,d])=>q('Find the tenth term.',a+9*d,'a + 9d = '+a+' + 9 × '+d)}),
make(10,'function','Algebra','Linear and quadratic functions',func,'Compare graphs and evaluate expressions.',{question:([k,a,b])=>q('Find f(−2).',fn(k,a,b,-2),'Substitute x = −2 into the function.')}),
make(10,'mensuration','Geometry & measurement','Cylinder capacity and fill',mens,'Relate volume and percentage fill.',{question:([r,h,w])=>q('Water volume ÷ π, to two decimal places?',Number((r*r*h*w/100).toFixed(2)),'r²h × percentage ÷ 100.','cm³')}),
make(10,'vectors','Geometry & measurement','Magnitude of a resultant',vectors,'Apply Pythagoras to vector components.',{question:([a,b,c,d])=>q('What is the magnitude squared of A+B?',(a+c)**2+(b+d)**2,'Square each resultant component and add.')}),
make(10,'finance','Number','Simple interest on savings',finance,'Compute simple interest from principal and rate.',{controls:[c('Principal (GH¢ tens)',5,20,10),c('Annual rate (%)',1,10,5)],results:([p,r])=>result(['Principal (GH¢)',p*10],['One-year interest (GH¢)',p*r/10],['Total (GH¢)',p*10+p*r/10]),question:([p,r])=>q('Interest after one year?',p*r/10,'Principal × rate ÷ 100.','GH¢')}),
make(11,'trig','Geometry & measurement','Trigonometric ratios',trig,'Calculate sine and cosine using a right triangle.',{question:([a,b])=>q('Find sine of θ to two decimal places.',Number((b/Math.hypot(a,b)).toFixed(2)),'Opposite ÷ hypotenuse.')}),
make(11,'series','Algebra','Sum of an arithmetic series',seq,'Calculate a finite arithmetic sum.',{question:([a,d])=>q('Sum of the first ten terms?',10*a+45*d,'10/2 × (2a + 9d).')}),
make(11,'circle','Geometry & measurement','Circle area and scaling',circle,'Relate circle area to squared radius.',{question:([r])=>q('Find the area ÷ π.',r*r,'A = πr².','cm²')}),
make(11,'vectors','Geometry & measurement','Resultant direction',vectors,'Use vector components to find magnitude.',{question:([a,b,c,d])=>q('Magnitude to two decimal places?',Number(Math.hypot(a+c,b+d).toFixed(2)),'√((Ax+Bx)² + (Ay+By)²).')}),
make(11,'probability','Data','Expected frequencies',prob,'Find an expected count.',{question:([n])=>q('Expected count of one face, to two decimal places?',Number((n/6).toFixed(2)),'Expected count = rolls × 1/6.')}),
make(12,'quadratic','Algebra','Quadratic intercepts and symmetry',func,'Evaluate the y-intercept and symmetrical points.',{guide:'Change a and b. Compare f(3) with f(−3): the two values are equal because the parabola is symmetric.',controls:[c('Function',1,1,1,func.controls[0].options),...func.controls.slice(1)],question:([k,a,b])=>q('Find f(3) + f(−3).',fn(k,a,b,3)+fn(k,a,b,-3),'The squared inputs are equal, so add the two equal function values.')}),
make(12,'modelling','Number','Model a transport journey',model,'Use a rate model to calculate total distance.',{question:([s,t])=>q('Distance if speed is doubled but time is unchanged?',2*s*t,'2 × speed × time.','km')}),
make(12,'statistics','Data','Data spread and mean',data,'Use deviations from the mean.',{question:([a,b,c])=>q('Find the mean to two decimal places.',Number(((a+b+c)/3).toFixed(2)),'Sum of values ÷ 3.')}),
make(12,'trig','Geometry & measurement','Calculate navigation bearings',vectors,'Interpret vector direction measured clockwise from north.',{question:([a,b,c,d])=>{const x=a+c,y=b+d;return x===0&&y===0?q('What is the magnitude of the zero resultant?',0,'A zero vector has no bearing.'):q('Bearing (nearest whole degree, 0–359)?',Math.round((Math.atan2(x,y)*180/Math.PI+360)%360)%360,'Measure clockwise from north using the resultant components.','°')}}),
make(12,'composite','Geometry & measurement','Optimise a tank design',mens,'Compare surface area and volume for changing dimensions.',{question:([r,h])=>q('Find the volume/surface-area ratio in cm, to two decimal places.',Number((r*h/(2*(r+h))).toFixed(2)),'πr²h ÷ [2πr(r+h)].','cm')})
];

const expression={...alg,question:([a,b,c]:Values)=>q('Evaluate '+a+' × 2 + '+b+'.',a*2+b,'Multiply first, then add.'),guide:'Change the coefficient and constant. Substitute 2 for the unknown.'};
const rate={...finance,question:([a,b]:Values)=>q('Find the cost of twice as many items.',2*a*b,'Double the quantity, then multiply by the unit price.','GH¢')};
const percentage={...frac,controls:[c('Equal parts',4,20,10),c('Shaded parts',0,20,5)],question:([d,n]:Values)=>q('What percentage is shaded (nearest whole percent)?',Math.round(100*n/d),'Shaded parts ÷ total × 100.','%')};
const classData={...data,question:([a,b,c]:Values)=>q('Find the median count.',[a,b,c].sort((x,y)=>x-y)[1],'Order the three counts and select the middle one.')};
const place={...arithmetic(9,'count'),summary:'Use two sets of counters to represent tens and ones.',guide:'Each blue counter represents a ten and each orange counter a one.',controls:[c('Tens',0,9,3),c('Ones',0,9,5)],results:([a,b]:Values)=>result(['Tens',a],['Ones',b],['Number',10*a+b]),question:([a,b]:Values)=>q('What number is represented?',10*a+b,10*a+' + '+b+' = '+(10*a+b))};
const placeBig=(mult:number)=>({...place,summary:'Each coloured counter represents a labelled place value.',guide:'Compare the place values and add their contributions.',controls:[c('Groups of '+10*mult,0,9,3),c('Groups of '+mult,0,9,5)],results:([a,b]:Values)=>result(['Number',(10*a+b)*mult]),question:([a,b]:Values)=>q('What value do the two groups represent?',(10*a+b)*mult,a+' × '+10*mult+' + '+b+' × '+mult)});
const rotate={...trans,controls:[c('Transformation',2,2,2,trans.controls[0].options),c('Amount',1,1,1)]};
for(const g of [1,2,3] as Grade[]){
 lessons.push(make(g,'place-value','Number','Build numbers with tens and ones',place,'Combine groups of ten and individual units.'));
 if(g===1)lessons.push(make(g,'equal-parts','Number','Share a shape equally',fraction(4),'Recognise equal parts.'));
 if(g!==2)lessons.push(make(g,'patterns','Algebra','Continue a step pattern',seq,'Predict the next values.',{controls:[c('First term',1,4,2),c('Step',1,g===1?2:5,2)]}));
 if(g!==1)lessons.push(make(g,'solid-shapes','Geometry & measurement','Count faces of solids',geometry,'Recognise faces of familiar objects.'));
 if(g===2)lessons.push(make(g,'fruit-chart','Data','Compare fruit groups',data,'Read and compare counts.'));
 if(g===3)lessons.push(make(g,'length','Geometry & measurement','Measure a classroom object',measure,'Use a ruler accurately.'));
}
for(const g of [4,5,6] as Grade[]){
 lessons.push(make(g,'place-value','Number','Represent large place values',placeBig(10**(g-2)),'Combine tens-based place values.'));
 lessons.push(make(g,'groups','Number','Multiply equal groups',arithmetic(g+2,'multiply'),'Model multiplication using groups.'));
 if(g===6)lessons.push(make(g,'fraction-percent','Number','Convert a fraction to a percent',percentage,'Relate fractions and percentages.'));
 if(g!==4)lessons.push(make(g,'pattern','Algebra','Find terms in a growing pattern',seq,'Extend an arithmetic pattern.'));
 lessons.push(make(g,'expression','Algebra','Substitute into an expression',expression,'Evaluate a simple expression.'));
 if(g!==6)lessons.push(make(g,'unknown','Algebra','Find an unknown quantity',alg,'Solve an equation using a balance.'));
 lessons.push(make(g,'shape-properties','Geometry & measurement','Compare solid properties',geometry,'Inspect shapes and their properties.'));
 if(g===6)lessons.push(make(g,'angle','Geometry & measurement','Calculate supplementary angles',angle,'Use a straight angle of 180 degrees.'));
 if(g===4)lessons.push(make(g,'data','Data','Read a fruit chart',data,'Interpret and compare the values.'));
 if(g!==6)lessons.push(make(g,'chance','Data','Explore fair dice',prob,'Compare observed and expected chance.'));
}
for(const g of [7,8,9] as Grade[]){
 lessons.push(make(g,'place-value','Number','Read large place values',placeBig(10**(g-3)),'Represent values using powers of ten.'));
 lessons.push(make(g,'number-operations','Number','Multiplication and division groups',arithmetic(12,'divide'),'Use the inverse relationship between multiplication and division.'));
 lessons.push(make(g,'percent','Number','Fractions and percentages',percentage,'Convert fractions to percentages.'));
 if(g!==7)lessons.push(make(g,'rates','Number','Compare unit rates',rate,'Use proportional reasoning for purchases.'));
 lessons.push(make(g,'pattern','Algebra','Investigate arithmetic patterns',seq,'Identify constant differences.'));
 lessons.push(make(g,'expression','Algebra','Evaluate an expression',expression,'Substitute a numerical value.'));
 if(g!==7)lessons.push(make(g,'equation','Algebra','Solve a linear equation',alg,'Isolate an unknown.'));
 if(g===7)lessons.push(make(g,'solids','Geometry & measurement','Inspect solid shapes',geometry,'Recognise geometric properties.'));
 if(g!==8)lessons.push(make(g,'median','Data','Find the median of three counts',classData,'Order observations to find the median.'));
 if(g!==7)lessons.push(make(g,'chance','Data','Expected and experimental chance',prob,'Compare theoretical and experimental frequencies.'));
}
for(const g of [10,11,12] as Grade[]){
 if(g!==12)lessons.push(make(g,'real-numbers','Number','Fractions, decimals and percentages',percentage,'Connect rational number representations.'));
 if(g!==12)lessons.push(make(g,'equations','Algebra','Solve a linear equation',alg,'Model and solve a linear equation.'));
 if(g===11)lessons.push(make(g,'proportional','Number','Compare unit rates',rate,'Apply direct proportion to costs.'));
 if(g!==11)lessons.push(make(g,'chance','Data','Expected frequency of dice',prob,'Use the model of a fair die.'));
 if(g!==12)lessons.push(make(g,'statistics','Data','Calculate the median',classData,'Interpret the middle value of ordered data.'));
}

export function assessmentValues(lab:Lab,round:number,seed=1):Values {let s=(seed+round*2654435761)>>>0;return normalize(lab,lab.controls.map(x=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return x.min+Math.floor(s/4294967296*(x.max-x.min+1))}))}
export const catalog:Lab[]=[...labs, ...[arithmetic(10,'count'),rectangle,measure,data,seq,finance,angle,circle]];
