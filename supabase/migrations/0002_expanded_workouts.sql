-- Pippo v1.1: pain-aware check-in copy, more movement options, and difficulty filters.
-- Run this after 0001 when upgrading an existing database. Fresh installs can use the
-- expanded 0001 seed directly.

alter table public.workouts
  add column if not exists difficulty text not null default 'beginner';

update public.workouts set difficulty = case
  when id in ('e2', 'e3', 'e4', 'q6') then 'advanced'
  when id in ('c2', 'c3', 'e1', 'q2', 'q3', 'q5') then 'steady'
  else 'beginner'
end;

alter table public.workouts drop constraint if exists workouts_difficulty_check;
alter table public.workouts add constraint workouts_difficulty_check
  check (difficulty in ('beginner', 'steady', 'advanced'));

insert into public.exercises (id, name, muscle_group, equipment, intensity, impact_areas, swap_ids) values
('standing_march','Standing march','full body','none',1,'{}','{}'),
('wall_pushups','Wall push-ups','chest','none',1,'{wrist}','{incline_pushups_fists}'),
('sit_to_stand','Sit to stand','legs','none',1,'{knee}','{glute_bridge}'),
('bird_dog','Bird dog','core','none',2,'{back}','{dead_bug}'),
('heel_raises','Heel raises','calves','none',1,'{ankle}','{seated_hamstring}'),
('thoracic_rotation','Open book rotation','spine','none',1,'{back}','{cat_cow}'),
('reverse_lunge','Reverse lunges','legs','none',3,'{knee}','{chair_squats}'),
('planks','Plank hold','core','none',3,'{back}','{dead_bug}'),
('burpees','Burpees','full body','none',5,'{knee,ankle,back}','{step_jacks}'),
('plank_shoulder_taps','Plank shoulder taps','core','none',4,'{wrist,shoulder}','{dead_bug}'),
('single_leg_deadlift','Single-leg deadlift','legs','dumbbells',4,'{back}','{glute_bridge}'),
('renegade_rows','Renegade rows','back','dumbbells',4,'{back,wrist}','{chest_supported_rows}'),
('split_squats','Split squats','legs','none',4,'{knee}','{chair_squats}'),
('skaters','Skaters','full body','none',4,'{ankle}','{step_jacks}'),
('banded_good_morning','Banded good mornings','back','bands',3,'{back}','{banded_glute_bridge}')
on conflict (id) do nothing;

insert into public.workouts (id, title, type, duration_min, difficulty, equipment) values
('bd3','Cozy recovery','bad_day',15,'beginner','none'),
('c3','Slow Sunday flow','calm',30,'steady','none'),
('e3','Athlete circuit','energetic',30,'advanced','none'),
('e4','Total-body lift','energetic',45,'advanced','dumbbells'),
('q4','15-minute no-rush','quick',15,'beginner','none'),
('q5','30-minute steady sweat','quick',30,'steady','none'),
('q6','45-minute challenge','quick',45,'advanced','none')
on conflict (id) do update set difficulty = excluded.difficulty;

insert into public.workout_exercises (workout_id, exercise_id, position) values
('bd3','standing_march',1),('bd3','cat_cow',2),('bd3','bird_dog',3),
('c3','hip_openers',1),('c3','thoracic_rotation',2),('c3','seated_hamstring',3),('c3','deep_breathing',4),
('e3','reverse_lunge',1),('e3','planks',2),('e3','skaters',3),('e3','burpees',4),
('e4','single_leg_deadlift',1),('e4','renegade_rows',2),('e4','split_squats',3),('e4','plank_shoulder_taps',4),
('q4','standing_march',1),('q4','wall_pushups',2),('q4','sit_to_stand',3),
('q5','chair_squats',1),('q5','glute_bridge',2),('q5','bird_dog',3),('q5','step_jacks',4),
('q6','burpees',1),('q6','plank_shoulder_taps',2),('q6','single_leg_deadlift',3)
on conflict (workout_id, position) do nothing;
