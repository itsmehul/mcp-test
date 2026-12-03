CREATE TABLE `organisation` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`sport` text NOT NULL,
	`league` text NOT NULL,
	`country` text NOT NULL,
	`region` text NOT NULL,
	`city` text NOT NULL,
	`kind` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `organisation_name_idx` ON `organisation` (`name`);--> statement-breakpoint
CREATE INDEX `organisation_sport_idx` ON `organisation` (`sport`);--> statement-breakpoint
CREATE INDEX `organisation_league_idx` ON `organisation` (`league`);--> statement-breakpoint
CREATE INDEX `organisation_country_idx` ON `organisation` (`country`);--> statement-breakpoint
CREATE INDEX `organisation_region_idx` ON `organisation` (`region`);--> statement-breakpoint
CREATE INDEX `organisation_kind_idx` ON `organisation` (`kind`);--> statement-breakpoint
CREATE TABLE `person` (
	`id` text PRIMARY KEY NOT NULL,
	`organisation_id` text NOT NULL,
	`name` text NOT NULL,
	`role` text NOT NULL,
	`sport` text NOT NULL,
	`league` text NOT NULL,
	`region` text NOT NULL,
	`email` text NOT NULL,
	`phone` text NOT NULL,
	FOREIGN KEY (`organisation_id`) REFERENCES `organisation`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `person_org_idx` ON `person` (`organisation_id`);--> statement-breakpoint
CREATE INDEX `person_name_idx` ON `person` (`name`);--> statement-breakpoint
CREATE INDEX `person_role_idx` ON `person` (`role`);--> statement-breakpoint
CREATE INDEX `person_sport_idx` ON `person` (`sport`);--> statement-breakpoint
CREATE INDEX `person_league_idx` ON `person` (`league`);--> statement-breakpoint
CREATE INDEX `person_region_idx` ON `person` (`region`);--> statement-breakpoint
CREATE TABLE `saved_list` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `saved_list_user_idx` ON `saved_list` (`user_id`);--> statement-breakpoint
CREATE TABLE `saved_list_item` (
	`id` text PRIMARY KEY NOT NULL,
	`list_id` text NOT NULL,
	`organisation_id` text,
	`person_id` text,
	FOREIGN KEY (`list_id`) REFERENCES `saved_list`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`organisation_id`) REFERENCES `organisation`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`person_id`) REFERENCES `person`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `saved_list_item_list_idx` ON `saved_list_item` (`list_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `saved_list_item_org_idx` ON `saved_list_item` (`list_id`,`organisation_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `saved_list_item_person_idx` ON `saved_list_item` (`list_id`,`person_id`);--> statement-breakpoint
CREATE TABLE `contact_reveal` (
	`user_id` text NOT NULL,
	`person_id` text NOT NULL,
	`revealed_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`person_id`) REFERENCES `person`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `contact_reveal_user_person_idx` ON `contact_reveal` (`user_id`,`person_id`);--> statement-breakpoint
DROP TABLE `brewery`;--> statement-breakpoint
DROP TABLE `dataset_sync`;
