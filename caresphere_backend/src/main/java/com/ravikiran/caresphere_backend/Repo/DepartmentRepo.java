package com.ravikiran.caresphere_backend.Repo;

import com.ravikiran.caresphere_backend.Model.Department;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface DepartmentRepo extends JpaRepository<Department,Integer> {


}
