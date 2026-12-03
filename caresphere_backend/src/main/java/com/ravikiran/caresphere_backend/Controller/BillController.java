package com.ravikiran.caresphere_backend.Controller;

import com.ravikiran.caresphere_backend.Model.Bill;
import com.ravikiran.caresphere_backend.Service.BillService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class BillController {

    @Autowired
    private BillService billService;

    @RequestMapping("/bills/{id}")
    public Bill findById(@PathVariable Integer id) {
        return billService.findById(id);
    }

    @RequestMapping("/bills")
    public List<Bill> findAll() {
        return billService.findAll();
    }
}
