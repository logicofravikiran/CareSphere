package com.ravikiran.caresphere_backend.Service;

import com.ravikiran.caresphere_backend.Model.Department;
import com.ravikiran.caresphere_backend.Repo.DepartmentRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class DepartmentService {
    @Autowired
    DepartmentRepo departmentRepo;

    public Department findDepartmentById(int id) {
        return departmentRepo.findById(id).orElse(null);
    }

    public List<Department> findAllDepartments() {
        return departmentRepo.findAll();
    }

    public void  saveDepartment(Department department) {
        departmentRepo.save(department);
    }

    public void deleteDepartmentById(Integer id) {
        departmentRepo.deleteById(id);
    }

    public void updateDepartment(Integer id, Department department) {
        departmentRepo.save(department);
    }
}
