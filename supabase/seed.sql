-- OPCIONAL: post-its de ejemplo. Ejecutalo una sola vez, despues de schema.sql.
insert into public.notes (text, color, rotation, created_at) values
  ('Si no conoces a nadie en el salón, siéntate adelante. Alguien se va a sentar a tu lado.', 'sun',   -2.0, now() - interval '8 minutes'),
  ('El pasto de la explanada está perfecto para comer. Trae tu lunch y súmate.',               'sky',    1.8, now() - interval '7 minutes'),
  ('¿Te fue mal en un quiz? Pide los apuntes. La mayoría dice que sí.',                        'rose',  -1.1, now() - interval '6 minutes'),
  ('Buenos días a quien lee esto entre clase y clase. Ya vas a la mitad del día.',             'mint',   2.0, now() - interval '5 minutes'),
  ('Si ves a alguien nuevo con el mapa del campus, pregúntale si necesita ayuda.',             'lilac', -2.0, now() - interval '4 minutes'),
  ('El equipo de trabajo también puede ser para platicar. Queden en la biblioteca.',           'peach',  1.4, now() - interval '3 minutes'),
  ('Hoy alguien te va a sonreír en el pasillo. Si no pasa, empieza tú.',                       'sun',    2.0, now() - interval '2 minutes'),
  ('Este muro es de todos. Deja algo que te hubiera gustado leer en tu primera semana.',       'rose',  -1.6, now() - interval '1 minute');
