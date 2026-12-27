package com.campusswap;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class CampusSwapApiApplication {

	public static void main(String[] args) {
		SpringApplication.run(CampusSwapApiApplication.class, args);
	}
}
