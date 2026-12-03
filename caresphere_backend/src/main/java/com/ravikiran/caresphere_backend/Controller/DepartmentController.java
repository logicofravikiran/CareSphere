package com.ravikiran.caresphere_backend.Controller;

import com.ravikiran.caresphere_backend.Model.Department;
import com.ravikiran.caresphere_backend.Service.DepartmentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class DepartmentController {
    @Autowired
    DepartmentService departmentService;

    @RequestMapping("/departments/{id}")
    public Department findById(@PathVariable Integer id) {
        return departmentService.findDepartmentById(id);
    }

    @RequestMapping("/departments")
    public List<Department> findByName(String name){
        return departmentService.findAllDepartments();
    }

    @PostMapping("/departments")
    public void save(@RequestBody Department department) {
        departmentService.saveDepartment(department);
    }

    @DeleteMapping("/departments/{id}")
    public void deleteDepartmentById(@PathVariable Integer id) {
        departmentService.deleteDepartmentById(id);
    }

    @PutMapping("/departments/{id}")
    public void updateDepartment(@RequestBody Department department,@PathVariable Integer id) {
        departmentService.updateDepartment(id,department);
    }
}
