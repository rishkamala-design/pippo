-- Pippo v1 schema. Run in Supabase: SQL Editor > New query > paste > Run.

-- ============ USER TABLES ============
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  equipment text[] not null default '{none}',
  xp_total int not null default 0,
  level int not null default 1,
  pippo_stage int not null default 0 check (pippo_stage between 0 and 4),
  rest_tokens int not null default 1 check (rest_tokens between 0 and 3),
  created_at timestamptz not null default now()
);

create table public.check_ins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null default current_date,
  mood text not null check (mood in ('happy','calm','stressed','energized','low')),
  energy int not null check (energy between 1 and 5),
  sleep int not null check (sleep between 1 and 5),
  soreness int not null check (soreness between 1 and 5),
  pain_areas text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (user_id, date)
);

create table public.streaks (
  user_id uuid primary key references auth.users(id) on delete cascade,
  current int not null default 0,
  longest int not null default 0,
  last_active_date date,
  tokens_used date[] not null default '{}'
);

-- ============ CONTENT TABLES (read-only for users) ============
create table public.exercises (
  id text primary key,
  name text not null,
  muscle_group text not null,
  equipment text not null default 'none' check (equipment in ('none','dumbbells','bands')),
  intensity int not null default 2 check (intensity between 1 and 5),
  impact_areas text[] not null default '{}',   -- e.g. {knee}. Used for pain-aware swaps
  swap_ids text[] not null default '{}'        -- exercise ids to use instead
);

create table public.workouts (
  id text primary key,
  title text not null,
  type text not null check (type in ('bad_day','calm','energetic','quick')),
  duration_min int not null,
  difficulty text not null default 'beginner' check (difficulty in ('beginner','steady','advanced')),
  equipment text not null default 'none' check (equipment in ('none','dumbbells','bands'))
);

create table public.workout_exercises (
  workout_id text references public.workouts(id) on delete cascade,
  exercise_id text references public.exercises(id),
  position int not null,
  primary key (workout_id, position)
);

create table public.badges (
  code text primary key,
  name text not null,
  description text not null
);

create table public.foods (
  id serial primary key,
  name text not null unique,
  serving text not null,
  calories int not null,
  protein numeric(5,1) not null,
  carbs numeric(5,1) not null,
  fat numeric(5,1) not null
);

-- ============ ACTIVITY TABLES ============
create table public.workout_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workout_id text not null references public.workouts(id),
  date date not null default current_date,
  completed boolean not null default true,
  felt_rating int check (felt_rating between 1 and 5),
  xp_earned int not null default 0,
  created_at timestamptz not null default now()
);

create table public.user_badges (
  user_id uuid references auth.users(id) on delete cascade,
  badge_code text references public.badges(code),
  earned_at timestamptz not null default now(),
  primary key (user_id, badge_code)
);

create table public.food_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  food_id int not null references public.foods(id),
  servings numeric(4,1) not null default 1,
  date date not null default current_date,
  created_at timestamptz not null default now()
);

create index on public.check_ins (user_id, date desc);
create index on public.workout_logs (user_id, date desc);
create index on public.food_logs (user_id, date desc);

-- ============ ROW LEVEL SECURITY ============
alter table public.profiles enable row level security;
alter table public.check_ins enable row level security;
alter table public.streaks enable row level security;
alter table public.workout_logs enable row level security;
alter table public.user_badges enable row level security;
alter table public.food_logs enable row level security;
alter table public.exercises enable row level security;
alter table public.workouts enable row level security;
alter table public.workout_exercises enable row level security;
alter table public.badges enable row level security;
alter table public.foods enable row level security;

create policy "own profile" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "own streak" on public.streaks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own check_ins" on public.check_ins for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own workout_logs" on public.workout_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own user_badges" on public.user_badges for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own food_logs" on public.food_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "read exercises" on public.exercises for select to authenticated using (true);
create policy "read workouts" on public.workouts for select to authenticated using (true);
create policy "read workout_exercises" on public.workout_exercises for select to authenticated using (true);
create policy "read badges" on public.badges for select to authenticated using (true);
create policy "read foods" on public.foods for select to authenticated using (true);

-- ============ AUTO-CREATE PROFILE + STREAK ON SIGNUP ============
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name) values (new.id, split_part(new.email, '@', 1));
  insert into public.streaks (user_id) values (new.id);
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============ SEED: EXERCISES ============
insert into public.exercises (id, name, muscle_group, equipment, intensity, impact_areas, swap_ids) values
('box_breathing','Box breathing','breath','none',1,'{}','{}'),
('cat_cow','Cat-cow stretch','spine','none',1,'{}','{}'),
('neck_rolls','Neck rolls','neck','none',1,'{}','{}'),
('shoulder_circles','Shoulder circles','shoulders','none',1,'{}','{}'),
('hip_openers','Hip openers','hips','none',1,'{}','{}'),
('childs_pose','Child''s pose','back','none',1,'{}','{}'),
('sun_salutation','Sun salutation','full body','none',2,'{}','{}'),
('seated_hamstring','Seated hamstring stretch','legs','none',1,'{}','{}'),
('deep_breathing','Deep breathing','breath','none',1,'{}','{}'),
('band_wrist_stretch','Band wrist stretches','wrists','bands',1,'{}','{}'),
('seated_twist','Seated twist','spine','none',1,'{}','{}'),
('wall_sit','Wall sit','legs','none',2,'{}','{}'),
('incline_pushups_fists','Incline push-ups on fists','chest','none',2,'{}','{}'),
('dead_bug','Dead bug','core','none',2,'{}','{}'),
('glute_bridge','Glute bridge','glutes','none',2,'{}','{}'),
('biceps_curls','Biceps curls','arms','dumbbells',2,'{}','{}'),
('chest_supported_rows','Chest-supported rows','back','dumbbells',2,'{}','{}'),
('step_jacks','Step jacks','full body','none',2,'{}','{}'),
('chair_squats','Chair squats','legs','none',2,'{}','{}'),
('lateral_raise','Lateral raise (light)','shoulders','dumbbells',2,'{}','{}'),
('banded_glute_bridge','Banded glute bridge','glutes','bands',2,'{}','{}'),
('banded_rows','Banded rows','back','bands',2,'{}','{}'),
('low_lunge_hold','Low lunge hold','legs','none',2,'{knee}','{seated_hamstring}'),
('band_pull_aparts','Band pull-aparts','shoulders','bands',2,'{shoulder}','{band_wrist_stretch}'),
('jump_squats','Jump squats','legs','none',4,'{knee}','{wall_sit}'),
('push_ups','Push-ups','chest','none',3,'{wrist}','{incline_pushups_fists}'),
('mountain_climbers','Mountain climbers','core','none',4,'{back}','{dead_bug}'),
('goblet_squats','Goblet squats','legs','dumbbells',3,'{knee}','{glute_bridge}'),
('overhead_press','Overhead press','shoulders','dumbbells',3,'{shoulder}','{biceps_curls}'),
('bent_over_rows','Bent-over rows','back','dumbbells',3,'{back}','{chest_supported_rows}'),
('jumping_jacks','Jumping jacks','full body','none',3,'{ankle}','{step_jacks}'),
('bodyweight_squats','Bodyweight squats','legs','none',2,'{knee}','{chair_squats}'),
('dumbbell_deadlift','Dumbbell deadlift','legs','dumbbells',3,'{back}','{glute_bridge}'),
('shoulder_press','Shoulder press','shoulders','dumbbells',3,'{shoulder}','{lateral_raise}'),
('banded_squats','Banded squats','legs','bands',3,'{knee}','{banded_glute_bridge}'),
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
('banded_good_morning','Banded good mornings','back','bands',3,'{back}','{banded_glute_bridge}');

-- ============ SEED: WORKOUTS ============
insert into public.workouts (id, title, type, duration_min, difficulty, equipment) values
('bd1','Gentle reset','bad_day',5,'beginner','none'),
('bd2','Slow mobility','bad_day',10,'beginner','none'),
('bd3','Cozy recovery','bad_day',15,'beginner','none'),
('c1','Calm flow','calm',10,'beginner','none'),
('c2','Band stretch & breathe','calm',20,'steady','bands'),
('c3','Slow Sunday flow','calm',30,'steady','none'),
('e1','Power burst','energetic',20,'steady','none'),
('e2','Dumbbell strength','energetic',20,'advanced','dumbbells'),
('e3','Athlete circuit','energetic',30,'advanced','none'),
('e4','Total-body lift','energetic',45,'advanced','dumbbells'),
('q1','5-minute wake-up','quick',5,'beginner','none'),
('q2','10-minute dumbbell quickie','quick',10,'steady','dumbbells'),
('q3','10-minute band burner','quick',10,'steady','bands'),
('q4','15-minute no-rush','quick',15,'beginner','none'),
('q5','30-minute steady sweat','quick',30,'steady','none'),
('q6','45-minute challenge','quick',45,'advanced','none');

insert into public.workout_exercises (workout_id, exercise_id, position) values
('bd1','box_breathing',1),('bd1','cat_cow',2),('bd1','neck_rolls',3),
('bd2','shoulder_circles',1),('bd2','hip_openers',2),('bd2','childs_pose',3),
('bd3','standing_march',1),('bd3','cat_cow',2),('bd3','bird_dog',3),
('c1','sun_salutation',1),('c1','low_lunge_hold',2),('c1','deep_breathing',3),
('c2','band_pull_aparts',1),('c2','seated_twist',2),('c2','box_breathing',3),
('c3','hip_openers',1),('c3','thoracic_rotation',2),('c3','seated_hamstring',3),('c3','deep_breathing',4),
('e1','jump_squats',1),('e1','push_ups',2),('e1','mountain_climbers',3),
('e2','goblet_squats',1),('e2','overhead_press',2),('e2','bent_over_rows',3),
('e3','reverse_lunge',1),('e3','planks',2),('e3','skaters',3),('e3','burpees',4),
('e4','single_leg_deadlift',1),('e4','renegade_rows',2),('e4','split_squats',3),('e4','plank_shoulder_taps',4),
('q1','jumping_jacks',1),('q1','bodyweight_squats',2),
('q2','dumbbell_deadlift',1),('q2','shoulder_press',2),
('q3','banded_squats',1),('q3','banded_rows',2),
('q4','standing_march',1),('q4','wall_pushups',2),('q4','sit_to_stand',3),
('q5','chair_squats',1),('q5','glute_bridge',2),('q5','bird_dog',3),('q5','step_jacks',4),
('q6','burpees',1),('q6','plank_shoulder_taps',2),('q6','single_leg_deadlift',3);

-- ============ SEED: BADGES ============
insert into public.badges (code, name, description) values
('first_checkin','First check-in','Completed your first daily check-in'),
('first_workout','First workout','Finished your first session'),
('streak3','3-day streak','Showed up 3 days in a row'),
('gentle_day','Showed up on a bad day','Did a session on a low-energy day');

-- ============ SEED: INDIAN FOODS (approximate values per serving) ============
insert into public.foods (name, serving, calories, protein, carbs, fat) values
('Roti','1 medium',100,3.0,18.0,2.0),
('Paratha (plain)','1 medium',200,4.5,28.0,8.0),
('Aloo paratha','1 medium',260,5.5,36.0,10.0),
('Naan','1 piece',260,8.0,45.0,5.0),
('Puri','1 piece',100,1.5,12.0,5.0),
('Steamed rice','1 katori',200,4.0,44.0,0.5),
('Jeera rice','1 katori',230,4.0,42.0,5.0),
('Veg pulao','1 katori',240,5.0,40.0,7.0),
('Biryani (chicken)','1 plate',450,22.0,55.0,15.0),
('Khichdi','1 katori',180,6.0,30.0,3.5),
('Dal (cooked)','1 katori',150,9.0,22.0,3.0),
('Dal tadka','1 katori',170,9.0,22.0,5.0),
('Moong dal','1 katori',140,10.0,20.0,2.5),
('Rajma','1 katori',190,9.0,28.0,4.0),
('Chole','1 katori',210,9.0,30.0,6.0),
('Sambar','1 katori',90,4.0,14.0,2.0),
('Rasam','1 katori',40,1.5,7.0,1.0),
('Idli','2 pieces',130,4.0,26.0,0.5),
('Dosa (plain)','1 medium',135,3.0,24.0,3.0),
('Masala dosa','1 medium',250,5.0,38.0,8.0),
('Uttapam','1 medium',190,5.0,30.0,5.0),
('Medu vada','1 piece',100,3.5,11.0,5.0),
('Upma','1 plate',230,5.0,36.0,7.0),
('Poha','1 plate',250,5.0,42.0,7.0),
('Besan chilla','1 piece',120,6.0,14.0,4.5),
('Paneer (cooked)','100 g',265,18.0,4.0,20.0),
('Paneer bhurji','1 katori',230,13.0,6.0,17.0),
('Palak paneer','1 katori',240,12.0,9.0,17.0),
('Paneer butter masala','1 katori',320,12.0,12.0,25.0),
('Aloo gobi','1 katori',130,3.0,17.0,6.0),
('Bhindi masala','1 katori',110,2.5,10.0,7.0),
('Baingan bharta','1 katori',120,2.5,12.0,7.0),
('Mixed veg curry','1 katori',120,3.0,14.0,6.0),
('Chicken curry','1 katori',220,20.0,6.0,13.0),
('Egg curry','1 katori',200,12.0,6.0,14.0),
('Boiled egg','1 egg',78,6.0,0.6,5.0),
('Omelette','2 eggs',190,12.0,1.5,15.0),
('Fish curry','1 katori',190,18.0,5.0,11.0),
('Curd','1 katori',98,6.0,7.0,5.0),
('Raita','1 katori',80,3.5,6.0,4.5),
('Buttermilk (chaas)','1 glass',40,2.0,4.0,1.5),
('Lassi (sweet)','1 glass',200,6.0,30.0,6.0),
('Masala chai','1 cup',90,2.5,13.0,3.0),
('Filter coffee','1 cup',70,2.5,9.0,3.0),
('Samosa','1 piece',260,4.0,28.0,15.0),
('Pakora','4 pieces',200,4.0,18.0,12.0),
('Dhokla','2 pieces',120,4.0,20.0,2.5),
('Sprouts salad','1 katori',100,7.0,16.0,1.0),
('Banana','1 medium',105,1.0,27.0,0.4),
('Apple','1 medium',95,0.5,25.0,0.3),
('Mango','1 cup',100,1.0,25.0,0.6),
('Peanuts (roasted)','1 handful',160,7.0,5.0,14.0),
('Almonds','10 pieces',70,2.5,2.5,6.0),
('Gulab jamun','1 piece',150,2.0,22.0,6.0),
('Kheer','1 katori',220,6.0,32.0,8.0);
